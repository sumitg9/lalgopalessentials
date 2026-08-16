import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import {
  ReceivePurchaseBatchInput,
  FIFOConsumptionResult,
  BatchAllocationResult,
  ProductCostSummary,
  ProductCostHistoryItem,
  InventoryBatchItem,
} from "@/types/inventory-costing.types";
import { resolveStoreId } from "@/lib/store-resolver";
import { AuditService } from "@/services/audit.service";

export class InventoryCostingService {
  /**
   * Receives incoming purchase stock, creates traceable InventoryBatch records,
   * updates inventory on-hand balances, and recalculates moving weighted average cost and last purchase cost.
   * Can be executed inside an existing Prisma transaction or standalone.
   */
  static async receivePurchase(
    input: ReceivePurchaseBatchInput,
    txClient?: Prisma.TransactionClient
  ) {
    const db = txClient || prisma;
    const { storeId, purchaseId, supplierId, createdById, items, sourceType = "PURCHASE" } = input;
    const actualStoreId = await resolveStoreId(storeId);

    const createdBatches = [];

    for (const item of items) {
      const quantity = new Prisma.Decimal(item.quantity);
      const unitCost = new Prisma.Decimal(item.unitCost);
      const totalCost = quantity.mul(unitCost);

      if (quantity.lessThanOrEqualTo(0)) {
        continue;
      }

      // 1. Create the authoritative InventoryBatch record
      const batch = await db.inventoryBatch.create({
        data: {
          storeId: actualStoreId,
          productId: item.productId,
          variantId: item.variantId || null,
          purchaseId: purchaseId || null,
          supplierId: supplierId || null,
          batchNumber: item.batchNumber || `BAT-${Date.now().toString().slice(-6)}`,
          quantityReceived: quantity,
          quantityRemaining: quantity,
          unitCost: unitCost,
          totalCost: totalCost,
          receivedAt: new Date(),
          expiryDate: item.expiryDate ? new Date(item.expiryDate) : null,
          sourceType,
          notes: item.notes || null,
        },
      });
      createdBatches.push(batch);

      // 2. Update / Create Inventory balance record
      const existingInv = await db.inventory.findFirst({
        where: {
          storeId: actualStoreId,
          productId: item.productId,
          variantId: item.variantId || null,
        },
      });

      const currentQty = existingInv ? existingInv.quantity : new Prisma.Decimal(0);
      const newTotalQty = currentQty.add(quantity);

      // 3. Compute new moving weighted average cost from all active batches
      const remainingBatches = await db.inventoryBatch.findMany({
        where: {
          storeId: actualStoreId,
          productId: item.productId,
          variantId: item.variantId || null,
          quantityRemaining: { gt: 0 },
        },
      });

      let totalVal = new Prisma.Decimal(0);
      let totalRemQty = new Prisma.Decimal(0);
      for (const b of remainingBatches) {
        totalVal = totalVal.add(b.quantityRemaining.mul(b.unitCost));
        totalRemQty = totalRemQty.add(b.quantityRemaining);
      }

      const newAvgCost = totalRemQty.greaterThan(0)
        ? totalVal.div(totalRemQty).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP)
        : unitCost;

      if (existingInv) {
        await db.inventory.update({
          where: { id: existingInv.id },
          data: {
            quantity: newTotalQty,
            averageCost: newAvgCost,
          },
        });
      } else {
        await db.inventory.create({
          data: {
            storeId: actualStoreId,
            productId: item.productId,
            variantId: item.variantId || null,
            quantity: newTotalQty,
            averageCost: newAvgCost,
          },
        });
      }

      // 4. Update Product model's lastPurchaseCost and averageCost
      await db.product.update({
        where: { id: item.productId },
        data: {
          lastPurchaseCost: unitCost,
          averageCost: newAvgCost,
          purchasePrice: unitCost, // Keep backward compatible base field in sync
        },
      });

      // 5. Record Inventory Transaction for ledger audit
      await db.inventoryTransaction.create({
        data: {
          storeId: actualStoreId,
          productId: item.productId,
          variantId: item.variantId || null,
          type: sourceType === "OPENING_BALANCE" ? "OPENING_STOCK" : "PURCHASE",
          quantity,
          previousQuantity: currentQty,
          newQuantity: newTotalQty,
          unitCost,
          referenceType: purchaseId ? "PURCHASE" : "MANUAL_BATCH",
          referenceId: purchaseId || batch.id,
          reason: `Stock inward batch ${batch.batchNumber} (${sourceType})`,
          createdById: createdById || null,
        },
      });
    }

    return createdBatches;
  }

  /**
   * Consumes inventory using strict FIFO (First In, First Out) ordering.
   * Depletes the oldest available batches first (receivedAt ASC, createdAt ASC, id ASC),
   * computes exact line item COGS, records OrderItemBatchAllocation records, and recalculates
   * the moving average cost of remaining stock.
   */
  static async consumeFIFO(
    input: {
      storeId: string;
      productId: string;
      variantId?: string | null;
      quantity: number;
      orderItemId?: string;
      allowNegativeStock?: boolean;
    },
    txClient?: Prisma.TransactionClient
  ): Promise<FIFOConsumptionResult> {
    const db = txClient || prisma;
    const { storeId, productId, variantId = null, quantity, orderItemId, allowNegativeStock = false } = input;
    const actualStoreId = await resolveStoreId(storeId);

    const qtyToConsume = new Prisma.Decimal(quantity);
    if (qtyToConsume.lessThanOrEqualTo(0)) {
      return {
        productId,
        variantId,
        totalQuantityConsumed: 0,
        totalCOGS: 0,
        averageUnitCost: 0,
        allocations: [],
        remainingStock: 0,
        newAverageCost: 0,
      };
    }

    // 1. Fetch available batches in chronological FIFO order
    const availableBatches = await db.inventoryBatch.findMany({
      where: {
        storeId: actualStoreId,
        productId,
        variantId: variantId || null,
        quantityRemaining: { gt: 0 },
      },
      orderBy: [
        { receivedAt: "asc" },
        { createdAt: "asc" },
        { id: "asc" },
      ],
    });

    let remainingNeeded = qtyToConsume;
    const allocations: BatchAllocationResult[] = [];
    let totalCOGS = new Prisma.Decimal(0);

    // 2. Consume from available batches
    for (const batch of availableBatches) {
      if (remainingNeeded.lessThanOrEqualTo(0)) break;

      const batchAvail = batch.quantityRemaining;
      const consumeFromBatch = Prisma.Decimal.min(remainingNeeded, batchAvail);
      const batchCostContribution = consumeFromBatch.mul(batch.unitCost);

      // Decrement batch remaining quantity
      const updatedRemaining = batchAvail.sub(consumeFromBatch);
      await db.inventoryBatch.update({
        where: { id: batch.id },
        data: { quantityRemaining: updatedRemaining },
      });

      // Record allocation
      if (orderItemId) {
        await db.orderItemBatchAllocation.create({
          data: {
            orderItemId,
            inventoryBatchId: batch.id,
            quantity: consumeFromBatch,
            unitCost: batch.unitCost,
            totalCost: batchCostContribution,
          },
        });
      }

      allocations.push({
        inventoryBatchId: batch.id,
        batchNumber: batch.batchNumber,
        quantityAllocated: Number(consumeFromBatch),
        unitCost: Number(batch.unitCost),
        totalCost: Number(batchCostContribution),
      });

      totalCOGS = totalCOGS.add(batchCostContribution);
      remainingNeeded = remainingNeeded.sub(consumeFromBatch);
    }

    // 3. Fallback for unallocated quantity (e.g. initial items without batch or negative stock)
    if (remainingNeeded.greaterThan(0)) {
      const product = await db.product.findUnique({
        where: { id: productId },
        select: { purchasePrice: true, averageCost: true, lastPurchaseCost: true },
      });

      const fallbackCost = product
        ? product.averageCost.greaterThan(0)
          ? product.averageCost
          : product.lastPurchaseCost.greaterThan(0)
          ? product.lastPurchaseCost
          : product.purchasePrice
        : new Prisma.Decimal(0);

      const fallbackContribution = remainingNeeded.mul(fallbackCost);
      totalCOGS = totalCOGS.add(fallbackContribution);

      // Create an automatic opening/system balance batch if no batches exist
      if (availableBatches.length === 0) {
        const openingBatch = await db.inventoryBatch.create({
          data: {
            storeId: actualStoreId,
            productId,
            variantId: variantId || null,
            batchNumber: `OPEN-${Date.now().toString().slice(-6)}`,
            quantityReceived: qtyToConsume,
            quantityRemaining: new Prisma.Decimal(0),
            unitCost: fallbackCost,
            totalCost: qtyToConsume.mul(fallbackCost),
            sourceType: "OPENING_BALANCE",
            notes: "Automatic system batch for unbatched sales item",
          },
        });

        if (orderItemId) {
          await db.orderItemBatchAllocation.create({
            data: {
              orderItemId,
              inventoryBatchId: openingBatch.id,
              quantity: remainingNeeded,
              unitCost: fallbackCost,
              totalCost: fallbackContribution,
            },
          });
        }

        allocations.push({
          inventoryBatchId: openingBatch.id,
          batchNumber: openingBatch.batchNumber,
          quantityAllocated: Number(remainingNeeded),
          unitCost: Number(fallbackCost),
          totalCost: Number(fallbackContribution),
        });
      }
    }

    // 4. Recalculate moving weighted average cost of remaining stock
    const remainingBatches = await db.inventoryBatch.findMany({
      where: {
        storeId: actualStoreId,
        productId,
        variantId: variantId || null,
        quantityRemaining: { gt: 0 },
      },
    });

    let totalVal = new Prisma.Decimal(0);
    let totalRemQty = new Prisma.Decimal(0);
    for (const b of remainingBatches) {
      totalVal = totalVal.add(b.quantityRemaining.mul(b.unitCost));
      totalRemQty = totalRemQty.add(b.quantityRemaining);
    }

    const newAvgCost = totalRemQty.greaterThan(0)
      ? totalVal.div(totalRemQty).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP)
      : totalCOGS.div(qtyToConsume).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);

    // Update Product averageCost
    await db.product.update({
      where: { id: productId },
      data: {
        averageCost: newAvgCost,
      },
    });

    // Update Inventory averageCost
    const inv = await db.inventory.findFirst({
      where: { storeId: actualStoreId, productId, variantId: variantId || null },
    });
    if (inv) {
      await db.inventory.update({
        where: { id: inv.id },
        data: { averageCost: newAvgCost },
      });
    }

    const averageUnitCost = totalCOGS.div(qtyToConsume).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);

    return {
      productId,
      variantId,
      totalQuantityConsumed: Number(qtyToConsume),
      totalCOGS: Number(totalCOGS),
      averageUnitCost: Number(averageUnitCost),
      allocations,
      remainingStock: Number(totalRemQty),
      newAverageCost: Number(newAvgCost),
    };
  }

  /**
   * Restores consumed batch quantities upon order cancellation or returns.
   */
  static async restoreBatch(
    input: {
      orderItemId: string;
      reason?: string;
    },
    txClient?: Prisma.TransactionClient
  ) {
    const db = txClient || prisma;
    const { orderItemId, reason = "Order cancelled" } = input;

    const allocations = await db.orderItemBatchAllocation.findMany({
      where: { orderItemId },
      include: {
        inventoryBatch: true,
      },
    });

    for (const alloc of allocations) {
      const batch = alloc.inventoryBatch;
      const restoredQty = batch.quantityRemaining.add(alloc.quantity);

      await db.inventoryBatch.update({
        where: { id: batch.id },
        data: { quantityRemaining: restoredQty },
      });

      // Recalculate moving average cost after restoration
      await this.recalculateProductMovingAverage(batch.storeId, batch.productId, batch.variantId, db);
    }

    return { success: true, restoredAllocationsCount: allocations.length };
  }

  /**
   * Recalculates and updates product and inventory moving weighted average cost.
   */
  static async recalculateProductMovingAverage(
    storeId: string,
    productId: string,
    variantId?: string | null,
    txClient?: Prisma.TransactionClient
  ) {
    const db = txClient || prisma;
    const actualStoreId = await resolveStoreId(storeId);

    const activeBatches = await db.inventoryBatch.findMany({
      where: {
        storeId: actualStoreId,
        productId,
        variantId: variantId || null,
        quantityRemaining: { gt: 0 },
      },
    });

    let totalVal = new Prisma.Decimal(0);
    let totalQty = new Prisma.Decimal(0);

    for (const b of activeBatches) {
      totalVal = totalVal.add(b.quantityRemaining.mul(b.unitCost));
      totalQty = totalQty.add(b.quantityRemaining);
    }

    if (totalQty.greaterThan(0)) {
      const avg = totalVal.div(totalQty).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
      await db.product.update({
        where: { id: productId },
        data: { averageCost: avg },
      });

      const inv = await db.inventory.findFirst({
        where: { storeId: actualStoreId, productId, variantId: variantId || null },
      });
      if (inv) {
        await db.inventory.update({
          where: { id: inv.id },
          data: { averageCost: avg },
        });
      }
      return Number(avg);
    }

    return 0;
  }

  /**
   * Returns all active batches with remaining quantity for a product.
   */
  static async getProductBatches(
    storeId: string,
    productId: string,
    variantId?: string | null
  ): Promise<InventoryBatchItem[]> {
    const actualStoreId = await resolveStoreId(storeId);

    const batches = await prisma.inventoryBatch.findMany({
      where: {
        storeId: actualStoreId,
        productId,
        variantId: variantId || null,
      },
      include: {
        product: { select: { name: true, sku: true } },
        variant: { select: { name: true } },
        supplier: { select: { name: true } },
        purchase: { select: { invoiceNumber: true } },
      },
      orderBy: [{ receivedAt: "desc" }, { createdAt: "desc" }],
    });

    return batches.map((b) => ({
      id: b.id,
      storeId: b.storeId,
      productId: b.productId,
      productName: b.product?.name,
      sku: b.product?.sku,
      variantId: b.variantId,
      variantName: b.variant?.name,
      purchaseId: b.purchaseId,
      purchaseInvoiceNumber: b.purchase?.invoiceNumber,
      purchaseItemId: b.purchaseItemId,
      supplierId: b.supplierId,
      supplierName: b.supplier?.name || "Direct / Opening Stock",
      batchNumber: b.batchNumber,
      quantityReceived: Number(b.quantityReceived),
      quantityRemaining: Number(b.quantityRemaining),
      unitCost: Number(b.unitCost),
      totalCost: Number(b.totalCost),
      receivedAt: b.receivedAt,
      expiryDate: b.expiryDate,
      sourceType: b.sourceType as any,
      notes: b.notes,
      createdAt: b.createdAt,
      updatedAt: b.updatedAt,
    }));
  }

  /**
   * Calculates total current inventory valuation for a store strictly from remaining batches:
   * Total Valuation = sum(batch.quantityRemaining * batch.unitCost)
   */
  static async calculateInventoryValuation(storeId: string) {
    const actualStoreId = await resolveStoreId(storeId);

    const activeBatches = await prisma.inventoryBatch.findMany({
      where: {
        storeId: actualStoreId,
        quantityRemaining: { gt: 0 },
      },
      include: {
        product: { select: { id: true, name: true, sku: true, sellingPrice: true } },
      },
    });

    let totalCostValuation = 0;
    let totalRetailValuation = 0;
    let totalRemainingUnits = 0;
    const productMap: Record<
      string,
      { productId: string; name: string; sku: string; units: number; costVal: number; retailVal: number }
    > = {};

    for (const b of activeBatches) {
      const remQty = Number(b.quantityRemaining);
      const unitCost = Number(b.unitCost);
      const sellingPrice = Number(b.product?.sellingPrice || 0);
      const costVal = remQty * unitCost;
      const retailVal = remQty * sellingPrice;

      totalCostValuation += costVal;
      totalRetailValuation += retailVal;
      totalRemainingUnits += remQty;

      if (!productMap[b.productId]) {
        productMap[b.productId] = {
          productId: b.productId,
          name: b.product?.name || "Unknown",
          sku: b.product?.sku || "",
          units: 0,
          costVal: 0,
          retailVal: 0,
        };
      }
      productMap[b.productId].units += remQty;
      productMap[b.productId].costVal += costVal;
      productMap[b.productId].retailVal += retailVal;
    }

    return {
      totalCostValuation: Math.round(totalCostValuation * 100) / 100,
      totalRetailValuation: Math.round(totalRetailValuation * 100) / 100,
      potentialProfit: Math.round((totalRetailValuation - totalCostValuation) * 100) / 100,
      totalRemainingUnits: Math.round(totalRemainingUnits * 1000) / 1000,
      activeBatchesCount: activeBatches.length,
      productBreakdown: Object.values(productMap),
    };
  }

  /**
   * Returns purchase cost history and price trends for a product across suppliers over time.
   */
  static async getProductCostHistory(storeId: string, productId: string): Promise<ProductCostHistoryItem[]> {
    const actualStoreId = await resolveStoreId(storeId);

    const batches = await prisma.inventoryBatch.findMany({
      where: {
        storeId: actualStoreId,
        productId,
      },
      include: {
        supplier: { select: { name: true } },
        purchase: { select: { invoiceNumber: true } },
      },
      orderBy: { receivedAt: "desc" },
    });

    return batches.map((b) => ({
      date: b.receivedAt,
      supplierName: b.supplier?.name || "Direct Inward / Opening",
      purchaseInvoiceNumber: b.purchase?.invoiceNumber,
      batchNumber: b.batchNumber,
      quantity: Number(b.quantityReceived),
      unitCost: Number(b.unitCost),
      totalCost: Number(b.totalCost),
      sourceType: b.sourceType,
    }));
  }

  /**
   * Initializes opening balance batches for existing products in a store that do not yet have batches.
   */
  static async initializeOpeningBalances(storeId: string) {
    const actualStoreId = await resolveStoreId(storeId);

    const products = await prisma.product.findMany({
      where: { storeId: actualStoreId, deletedAt: null },
      include: {
        inventory: { where: { storeId: actualStoreId } },
        batches: { where: { storeId: actualStoreId }, take: 1 },
      },
    });

    let createdCount = 0;

    for (const prod of products) {
      if (prod.batches.length === 0) {
        const onHand = prod.inventory[0]?.quantity ? Number(prod.inventory[0].quantity) : 0;
        const purchaseCost = Number(prod.purchasePrice) > 0 ? Number(prod.purchasePrice) : Number(prod.sellingPrice) * 0.75;

        if (onHand > 0) {
          await this.receivePurchase({
            storeId: actualStoreId,
            sourceType: "OPENING_BALANCE",
            items: [
              {
                productId: prod.id,
                quantity: onHand,
                unitCost: purchaseCost,
                batchNumber: `OPEN-${prod.sku}`,
                notes: "Initial inventory migration opening balance",
              },
            ],
          });
          createdCount++;
        }
      }
    }

    return { initializedProductsCount: createdCount };
  }
}

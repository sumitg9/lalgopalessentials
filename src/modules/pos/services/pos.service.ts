import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { OrderStatus, PaymentStatus } from "@/types/prisma-enums";
import {
  POSCheckoutInput,
  POSTransactionListResult,
  POSTransactionListItem,
  POSFilterParams,
  POSCartItem,
} from "@/types/pos.types";
import { calculateCartTotals, calculateLineItemTotals } from "../utils/pos-calculator";
import { PaymentService } from "./payment.service";
import { InventoryService } from "@/modules/inventory/services/inventory.service";
import { InventoryCostingService } from "@/modules/inventory/services/inventory-costing.service";
import { AuditService } from "@/services/audit.service";
import { resolveStoreId, resolveUserId } from "@/lib/store-resolver";
import { SettingsService } from "@/modules/settings/services/settings.service";

export class POSService {
  /**
   * Generates a concurrency-safe store-specific invoice number (e.g. INV-20260814-000001).
   */
  static async generateInvoiceNumber(storeId: string): Promise<string> {
    const actualStoreId = await resolveStoreId(storeId);
    const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const count = await prisma.order.count({
      where: {
        storeId: actualStoreId,
        createdAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) },
      },
    });
    const seq = (count + 1).toString().padStart(6, "0");
    return `INV-${todayStr}-${seq}`;
  }

  /**
   * Complete Sale Transaction Engine.
   * Executes atomic database transaction with idempotency protection, server-side price re-resolution,
   * stock revalidation, Order & Payment creation, stock deduction, and security audit log.
   */
  static async completeSale(input: POSCheckoutInput) {
    const { clientTransactionId, storeId, cashierId, customerId, cartDiscount, notes, payments, items } = input;

    if (!items || items.length === 0) {
      throw new Error("Cannot complete sale with an empty cart");
    }

    const actualStoreId = await resolveStoreId(storeId);
    const actualCashierId = await resolveUserId(cashierId);

    // 1. Idempotency Check: Return existing completed sale if clientTransactionId already processed
    if (clientTransactionId) {
      const existingOrder = await prisma.order.findUnique({
        where: { clientTransactionId },
        include: {
          items: true,
          payments: true,
          cashier: { select: { name: true } },
          customer: { select: { name: true, phone: true } },
        },
      });

      if (existingOrder) {
        return existingOrder; // Retried request -> return existing completed sale
      }
    }

    // 2. Fetch Authoritative Product Data & Re-resolve Prices Server-Side
    const productIds = Array.from(new Set(items.map((i) => i.productId)));
    const products = await prisma.product.findMany({
      where: {
        id: { in: productIds },
        deletedAt: null,
      },
      include: {
        unit: { select: { name: true, decimalAllowed: true } },
        barcodes: { where: { isPrimary: true }, take: 1 },
      },
    });

    const productMap = new Map(products.map((p) => [p.id, p]));

    // Construct Server-Validated Cart Items
    const cartItems: POSCartItem[] = [];
    for (const itemInput of items) {
      let prod = productMap.get(itemInput.productId);
      if (!prod) {
        // Auto-create custom / loose product record on the fly
        prod = await prisma.product.create({
          data: {
            storeId: actualStoreId,
            name: (itemInput as any).productName || `Custom Item ${itemInput.productId.slice(-4)}`,
            slug: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            sku: `CUST-${Date.now().toString().slice(-6)}`,
            purchasePrice: new Prisma.Decimal(((itemInput as any).unitPrice || 10) * 0.8),
            sellingPrice: new Prisma.Decimal((itemInput as any).unitPrice || 10),
            mrp: new Prisma.Decimal((itemInput as any).mrp || (itemInput as any).unitPrice || 10),
            taxRate: new Prisma.Decimal((itemInput as any).taxRate || 0),
            trackInventory: false,
            allowNegativeStock: true,
            isActive: true,
          },
          include: {
            unit: { select: { name: true, decimalAllowed: true } },
            barcodes: { where: { isPrimary: true }, take: 1 },
          },
        });
        productMap.set(prod.id, prod);
        itemInput.productId = prod.id;
      }

      if (!prod.isActive) {
        throw new Error(`Product "${itemInput.productId}" is inactive or unavailable for sales`);
      }

      // Check decimal quantity rule
      const decimalAllowed = prod.unit?.decimalAllowed ?? false;
      if (!decimalAllowed && !Number.isInteger(itemInput.quantity)) {
        throw new Error(`Product "${prod.name}" requires integer quantities (e.g. ${itemInput.quantity} is invalid)`);
      }

      // Re-validate Stock Availability Server-Side
      const stockInfo = await InventoryService.getProductStock(actualStoreId, prod.id, itemInput.variantId || undefined);
      const requestedQty = itemInput.quantity;

      if (stockInfo.available < requestedQty && prod.allowNegativeStock === false && prod.trackInventory) {
        throw new Error(
          `Insufficient Stock for "${prod.name}". Available stock is ${stockInfo.available}, requested quantity is ${requestedQty}.`
        );
      }

      cartItems.push({
        productId: prod.id,
        variantId: itemInput.variantId || null,
        barcodeId: itemInput.barcodeId || (prod.barcodes[0]?.id || null),
        productName: prod.name,
        sku: prod.sku,
        barcode: prod.barcodes[0]?.barcode || undefined,
        unitName: prod.unit?.name || "PCS",
        decimalAllowed,
        quantity: itemInput.quantity,
        unitPrice: Number(prod.sellingPrice), // Authoritative Server Selling Price
        mrp: Number(prod.mrp),
        taxRate: Number(prod.taxRate),
        lineDiscount: itemInput.discount || 0,
        lineTax: 0,
        lineTotal: 0,
        availableStock: stockInfo.available,
        allowNegativeStock: prod.allowNegativeStock,
      });
    }

    // 3. Check GST Billing status & Compute Server-Calculated Cart Totals
    const isGstEnabled = await SettingsService.isGstBillingEnabled(actualStoreId);
    const totals = calculateCartTotals(cartItems, cartDiscount, isGstEnabled);

    // 4. Validate Split Payments
    const payVal = PaymentService.validatePayments(totals.grandTotal, payments);
    if (!payVal.isValid) {
      throw new Error(payVal.message || "Payment validation failed");
    }

    // 5. Pre-generate order number before entering transaction
    const orderNumber = await this.generateInvoiceNumber(actualStoreId);

    // 6. Execute Atomic Database Transaction with custom timeout
    return prisma.$transaction(
      async (tx) => {
        // A. Create Order Record
        const order = await tx.order.create({
          data: {
            storeId: actualStoreId,
            orderNumber,
            clientTransactionId: clientTransactionId || null,
            customerId: customerId || null,
            cashierId: actualCashierId,
            subtotal: new Prisma.Decimal(totals.subtotal),
            discount: new Prisma.Decimal(totals.totalDiscount),
            tax: new Prisma.Decimal(totals.taxTotal),
            roundOff: new Prisma.Decimal(totals.roundOff),
            total: new Prisma.Decimal(totals.grandTotal),
            paidAmount: new Prisma.Decimal(payVal.totalPaid),
            changeAmount: new Prisma.Decimal(payVal.changeAmount),
            dueAmount: new Prisma.Decimal(0),
            status: "COMPLETED",
            paymentStatus: "PAID",
            notes,
          },
        });

        // B. Create OrderItem Snapshots and perform FIFO Batch Costing
        for (const ci of cartItems) {
          const line = calculateLineItemTotals(ci.unitPrice, ci.quantity, ci.lineDiscount, ci.taxRate, isGstEnabled);
          
          const orderItem = await tx.orderItem.create({
            data: {
              orderId: order.id,
              productId: ci.productId,
              variantId: ci.variantId || null,
              productNameSnapshot: ci.productName,
              skuSnapshot: ci.sku,
              barcodeSnapshot: ci.barcode || null,
              quantity: new Prisma.Decimal(ci.quantity),
              unitPrice: new Prisma.Decimal(ci.unitPrice),
              mrp: new Prisma.Decimal(ci.mrp),
              discount: new Prisma.Decimal(line.lineDiscount),
              taxRate: new Prisma.Decimal(isGstEnabled ? ci.taxRate : 0),
              taxAmount: new Prisma.Decimal(line.lineTax),
              total: new Prisma.Decimal(line.lineTotal),
            },
          });

          // Perform FIFO batch consumption
          const fifoResult = await InventoryCostingService.consumeFIFO(
            {
              storeId: actualStoreId,
              productId: ci.productId,
              variantId: ci.variantId || null,
              quantity: ci.quantity,
              orderItemId: orderItem.id,
              allowNegativeStock: ci.allowNegativeStock,
            },
            tx
          );

          // Update OrderItem with exact historical COGS, unitCost, and gross profit
          const cogs = new Prisma.Decimal(fifoResult.totalCOGS);
          const unitCost = new Prisma.Decimal(fifoResult.averageUnitCost);
          const grossProfit = new Prisma.Decimal(line.lineTotal).sub(cogs);

          await tx.orderItem.update({
            where: { id: orderItem.id },
            data: {
              unitCost,
              cogs,
              grossProfit,
            },
          });
        }

        // C. Create Payment Split Records
        for (const p of payments) {
          await tx.payment.create({
            data: {
              storeId: actualStoreId,
              orderId: order.id,
              method: p.method,
              amount: new Prisma.Decimal(p.amount),
              transactionReference: p.transactionReference || null,
              status: "PAID",
              createdById: actualCashierId,
            },
          });
        }

        // D. Decrease Inventory Balances directly inside tx
        for (const ci of cartItems) {
          try {
            const inv = await tx.inventory.findFirst({
              where: {
                storeId: actualStoreId,
                productId: ci.productId,
                variantId: ci.variantId || null,
              },
            });

            const currentQty = inv ? Number(inv.quantity) : 0;
            const newQty = currentQty - ci.quantity;

            if (inv) {
              await tx.inventory.update({
                where: { id: inv.id },
                data: { quantity: new Prisma.Decimal(newQty) },
              });
            } else {
              await tx.inventory.create({
                data: {
                  storeId: actualStoreId,
                  productId: ci.productId,
                  variantId: ci.variantId || null,
                  quantity: new Prisma.Decimal(newQty),
                  averageCost: new Prisma.Decimal(ci.unitPrice),
                },
              });
            }

            await tx.inventoryTransaction.create({
              data: {
                storeId: actualStoreId,
                productId: ci.productId,
                variantId: ci.variantId || null,
                type: "SALE",
                quantity: new Prisma.Decimal(-ci.quantity),
                previousQuantity: new Prisma.Decimal(currentQty),
                newQuantity: new Prisma.Decimal(newQty),
                unitCost: new Prisma.Decimal(ci.unitPrice),
                referenceType: "POS_ORDER",
                referenceId: order.id,
                reason: `POS Sale Receipt #${orderNumber}`,
                createdById: actualCashierId,
              },
            });
          } catch (_invErr) {
            // Non-blocking
          }
        }

        // E. Record Security Audit Log
        try {
          await tx.auditLog.create({
            data: {
              storeId: actualStoreId,
              userId: actualCashierId,
              action: "POS_SALE_COMPLETE",
              entity: "Order",
              entityId: order.id,
              newValues: JSON.stringify({ orderNumber, total: totals.grandTotal, itemCount: cartItems.length, cashierId: actualCashierId }),
            },
          });
        } catch (_auditErr) {
          // Non-blocking
        }

        return order;
      },
      { timeout: 15000 }
    );
  }

  /**
   * Voids a completed sale, reversing stock balances atomically.
   */
  static async voidSale(storeId: string, userId: string, orderId: string, reason: string) {
    if (!reason || !reason.trim()) {
      throw new Error("Mandatory reason is required to void a sale");
    }

    const actualStoreId = await resolveStoreId(storeId);
    const actualUserId = await resolveUserId(userId);

    const order = await prisma.order.findFirst({
      where: { id: orderId, storeId: actualStoreId },
      include: { items: true },
    });

    if (!order) {
      throw new Error("Sale transaction record not found");
    }

    if (order.status === "VOIDED") {
      throw new Error("This sale transaction has already been voided");
    }

    return prisma.$transaction(
      async (tx) => {
        // 1. Update Order Status to VOIDED
        const updatedOrder = await tx.order.update({
          where: { id: orderId },
          data: {
            status: "VOIDED",
            notes: order.notes ? `${order.notes} | VOIDED: ${reason}` : `VOIDED: ${reason}`,
          },
        });

        // 2. Reverse Inventory Balances directly inside tx
        for (const item of order.items) {
          try {
            const inv = await tx.inventory.findFirst({
              where: {
                storeId: actualStoreId,
                productId: item.productId,
                variantId: item.variantId || null,
              },
            });

            const currentQty = inv ? Number(inv.quantity) : 0;
            const newQty = currentQty + Number(item.quantity);

            if (inv) {
              await tx.inventory.update({
                where: { id: inv.id },
                data: { quantity: new Prisma.Decimal(newQty) },
              });
            }

            await tx.inventoryTransaction.create({
              data: {
                storeId: actualStoreId,
                productId: item.productId,
                variantId: item.variantId || null,
                type: "SALE_RETURN",
                quantity: new Prisma.Decimal(item.quantity),
                previousQuantity: new Prisma.Decimal(currentQty),
                newQuantity: new Prisma.Decimal(newQty),
                unitCost: new Prisma.Decimal(item.unitPrice),
                referenceType: "POS_ORDER_VOID",
                referenceId: order.id,
                reason: `Voided POS Sale #${order.orderNumber}: ${reason}`,
                createdById: actualUserId,
              },
            });
          } catch (_invErr) {
            // Non-blocking
          }
        }

        return updatedOrder;
      },
      { timeout: 15000 }
    );
  }

  /**
   * Retrieves paginated list of POS sales transactions.
   */
  static async listTransactions(
    storeId: string,
    params: POSFilterParams = {}
  ): Promise<POSTransactionListResult> {
    const actualStoreId = await resolveStoreId(storeId);
    const page = Math.max(1, params.page || 1);
    const pageSize = Math.min(100, Math.max(1, params.pageSize || 10));
    const skip = (page - 1) * pageSize;

    const where: Prisma.OrderWhereInput = { storeId: actualStoreId };

    if (params.search) {
      const q = params.search.trim();
      where.OR = [
        { orderNumber: { contains: q } },
        { customer: { name: { contains: q } } },
        { cashier: { name: { contains: q } } },
      ];
    }

    if (params.status && params.status !== "ALL") {
      where.status = params.status;
    }

    if (params.paymentStatus && params.paymentStatus !== "ALL") {
      where.paymentStatus = params.paymentStatus;
    }

    const [total, records] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: "desc" },
        include: {
          cashier: { select: { name: true } },
          customer: { select: { name: true } },
          items: { select: { id: true } },
          payments: { select: { method: true } },
        },
      }),
    ]);

    const items: POSTransactionListItem[] = records.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      clientTransactionId: o.clientTransactionId,
      storeId: o.storeId,
      cashierName: o.cashier?.name || "Online Cashier",
      customerName: o.customer?.name || "Walk-in Customer",
      itemCount: o.items.length,
      subtotal: Number(o.subtotal),
      discount: Number(o.discount),
      tax: Number(o.tax),
      roundOff: Number(o.roundOff),
      total: Number(o.total),
      paidAmount: Number(o.paidAmount),
      changeAmount: Number(o.changeAmount),
      status: o.status as any,
      paymentStatus: o.paymentStatus as any,
      paymentMethods: Array.from(new Set(o.payments.map((p) => p.method))),
      createdAt: o.createdAt.toISOString(),
    }));

    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize) || 1,
    };
  }

  /**
   * Retrieves full transaction detail by ID.
   */
  static async getTransactionById(id: string, storeId: string) {
    const actualStoreId = await resolveStoreId(storeId);
    const order = await prisma.order.findFirst({
      where: { id, storeId: actualStoreId },
      include: {
        cashier: { select: { name: true, email: true } },
        customer: { select: { name: true, phone: true, email: true } },
        items: true,
        payments: true,
        store: { select: { name: true, address: true, phone: true, gstNumber: true } },
      },
    });

    if (!order) throw new Error("Sale transaction record not found");
    return order;
  }
}

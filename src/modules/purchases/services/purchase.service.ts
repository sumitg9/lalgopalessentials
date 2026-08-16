import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { resolveStoreId, resolveUserId } from "@/lib/store-resolver";
import { InventoryCostingService } from "@/modules/inventory/services/inventory-costing.service";
import { AuditService } from "@/services/audit.service";

export interface CreatePurchaseItemInput {
  productId: string;
  variantId?: string | null;
  quantity: number;
  unitCost: number;
  taxRate?: number;
  discount?: number;
  batchNumber?: string;
  expiryDate?: Date | string;
}

export interface CreatePurchaseInput {
  supplierId: string;
  invoiceNumber: string;
  purchaseDate?: Date | string;
  status?: "RECEIVED" | "ORDERED" | "DRAFT";
  notes?: string;
  items: CreatePurchaseItemInput[];
}

export class PurchaseService {
  /**
   * Lists purchases for a store with supplier and item counts.
   */
  static async listPurchases(storeId: string) {
    const actualStoreId = await resolveStoreId(storeId);

    const purchases = await prisma.purchase.findMany({
      where: { storeId: actualStoreId },
      include: {
        supplier: { select: { id: true, name: true, phone: true } },
        items: {
          include: {
            product: { select: { id: true, name: true, sku: true } },
          },
        },
        createdBy: { select: { id: true, name: true } },
        batches: true,
      },
      orderBy: { purchaseDate: "desc" },
    });

    return purchases.map((p) => ({
      id: p.id,
      storeId: p.storeId,
      supplierId: p.supplierId,
      supplierName: p.supplier?.name || "Unknown Supplier",
      supplierPhone: p.supplier?.phone || "",
      invoiceNumber: p.invoiceNumber,
      purchaseDate: p.purchaseDate,
      subtotal: Number(p.subtotal),
      discount: Number(p.discount),
      tax: Number(p.tax),
      total: Number(p.total),
      paidAmount: Number(p.paidAmount),
      dueAmount: Number(p.dueAmount),
      status: p.status,
      notes: p.notes,
      itemCount: p.items.length,
      batchesCreatedCount: p.batches.length,
      items: p.items.map((i) => ({
        id: i.id,
        productId: i.productId,
        productName: i.product?.name || "Product",
        sku: i.product?.sku || "",
        quantity: Number(i.quantity),
        unitCost: Number(i.unitCost),
        taxRate: Number(i.taxRate),
        discount: Number(i.discount),
        total: Number(i.total),
      })),
    }));
  }

  /**
   * Creates a purchase order / inward receipt.
   * If status is RECEIVED, automatically creates InventoryBatch records and updates inventory on-hand and average cost.
   */
  static async createPurchase(
    storeId: string,
    userId: string,
    input: CreatePurchaseInput
  ) {
    const actualStoreId = await resolveStoreId(storeId);
    const actualUserId = await resolveUserId(userId);
    const { supplierId, invoiceNumber, purchaseDate = new Date(), status = "RECEIVED", notes, items } = input;

    if (!items || items.length === 0) {
      throw new Error("Cannot create purchase with no items");
    }

    let subtotal = 0;
    for (const it of items) {
      subtotal += it.quantity * it.unitCost;
    }

    return prisma.$transaction(async (tx) => {
      // 1. Create Purchase record
      const purchase = await tx.purchase.create({
        data: {
          storeId: actualStoreId,
          supplierId,
          invoiceNumber,
          purchaseDate: new Date(purchaseDate),
          subtotal: new Prisma.Decimal(subtotal),
          total: new Prisma.Decimal(subtotal),
          paidAmount: new Prisma.Decimal(subtotal),
          dueAmount: new Prisma.Decimal(0),
          status,
          notes,
          createdById: actualUserId,
        },
      });

      // 2. Create Purchase Items
      const createdItems = [];
      for (const it of items) {
        const lineTotal = it.quantity * it.unitCost;
        const item = await tx.purchaseItem.create({
          data: {
            purchaseId: purchase.id,
            productId: it.productId,
            variantId: it.variantId || null,
            quantity: new Prisma.Decimal(it.quantity),
            unitCost: new Prisma.Decimal(it.unitCost),
            taxRate: new Prisma.Decimal(it.taxRate || 0),
            discount: new Prisma.Decimal(it.discount || 0),
            total: new Prisma.Decimal(lineTotal),
          },
        });
        createdItems.push(item);
      }

      // 3. If RECEIVED, trigger batch creation & inventory update
      if (status === "RECEIVED") {
        await InventoryCostingService.receivePurchase(
          {
            storeId: actualStoreId,
            purchaseId: purchase.id,
            supplierId,
            createdById: actualUserId,
            sourceType: "PURCHASE",
            items: items.map((it) => ({
              productId: it.productId,
              variantId: it.variantId || null,
              quantity: it.quantity,
              unitCost: it.unitCost,
              batchNumber: it.batchNumber || `${invoiceNumber}-${it.productId.slice(-4)}`,
              expiryDate: it.expiryDate,
              notes: `Inward from invoice #${invoiceNumber}`,
            })),
          },
          tx
        );
      }

      // 4. Audit Log
      await AuditService.logSecurityEvent({
        storeId: actualStoreId,
        userId: actualUserId,
        action: "PURCHASE_CREATE",
        entity: "Purchase",
        entityId: purchase.id,
        newValues: { invoiceNumber, supplierId, total: subtotal, status },
      });

      return purchase;
    });
  }

  /**
   * Receives an existing DRAFT / ORDERED purchase order and posts it to inventory with batch creation.
   */
  static async receivePurchase(storeId: string, userId: string, purchaseId: string) {
    const actualStoreId = await resolveStoreId(storeId);
    const actualUserId = await resolveUserId(userId);

    const purchase = await prisma.purchase.findUnique({
      where: { id: purchaseId },
      include: { items: true },
    });

    if (!purchase) throw new Error("Purchase record not found");
    if (purchase.status === "RECEIVED") throw new Error("Purchase is already marked as RECEIVED");

    return prisma.$transaction(async (tx) => {
      const updated = await tx.purchase.update({
        where: { id: purchaseId },
        data: { status: "RECEIVED" },
      });

      await InventoryCostingService.receivePurchase(
        {
          storeId: actualStoreId,
          purchaseId: purchase.id,
          supplierId: purchase.supplierId,
          createdById: actualUserId,
          sourceType: "PURCHASE",
          items: purchase.items.map((it) => ({
            productId: it.productId,
            variantId: it.variantId || null,
            quantity: Number(it.quantity),
            unitCost: Number(it.unitCost),
            batchNumber: `${purchase.invoiceNumber}-${it.productId.slice(-4)}`,
          })),
        },
        tx
      );

      await AuditService.logSecurityEvent({
        storeId: actualStoreId,
        userId: actualUserId,
        action: "PURCHASE_RECEIVE",
        entity: "Purchase",
        entityId: purchase.id,
        newValues: { status: "RECEIVED" },
      });

      return updated;
    });
  }
}

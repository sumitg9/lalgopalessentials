import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { StockMovementFilterParams, StockMovementResult, StockMovementItem } from "@/types/inventory.types";

export class StockMovementService {
  /**
   * Lists immutable stock movement transaction history entries.
   */
  static async listMovements(
    storeId: string,
    params: StockMovementFilterParams = {}
  ): Promise<StockMovementResult> {
    const page = Math.max(1, params.page || 1);
    const pageSize = Math.min(100, Math.max(1, params.pageSize || 10));
    const skip = (page - 1) * pageSize;

    const where: Prisma.InventoryTransactionWhereInput = {
      storeId,
    };

    if (params.search) {
      const q = params.search.trim();
      where.product = {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { sku: { contains: q, mode: "insensitive" } },
        ],
      };
    }

    if (params.productId) {
      where.productId = params.productId;
    }

    if (params.type && params.type !== "ALL") {
      where.type = params.type;
    }

    if (params.startDate || params.endDate) {
      where.createdAt = {};
      if (params.startDate) where.createdAt.gte = new Date(params.startDate);
      if (params.endDate) where.createdAt.lte = new Date(params.endDate);
    }

    const [total, records] = await Promise.all([
      prisma.inventoryTransaction.count({ where }),
      prisma.inventoryTransaction.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: "desc" },
        include: {
          store: { select: { name: true } },
          product: { select: { name: true, sku: true } },
          variant: { select: { name: true } },
          createdBy: { select: { name: true } },
        },
      }),
    ]);

    const items: StockMovementItem[] = records.map((t) => {
      const qty = Number(t.quantity);
      const unitCost = Number(t.unitCost);
      return {
        id: t.id,
        storeId: t.storeId,
        storeName: t.store.name,
        productId: t.productId,
        productName: t.product.name,
        sku: t.product.sku,
        variantId: t.variantId,
        variantName: t.variant?.name || undefined,
        type: t.type,
        typeLabel: t.type.replace(/_/g, " "),
        quantity: qty,
        previousQuantity: Number(t.previousQuantity),
        newQuantity: Number(t.newQuantity),
        unitCost,
        totalCost: Math.abs(qty) * unitCost,
        referenceType: t.referenceType,
        referenceId: t.referenceId,
        reason: t.reason,
        notes: t.notes,
        createdById: t.createdById,
        createdByName: t.createdBy?.name || "System",
        createdAt: t.createdAt.toISOString(),
      };
    });

    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize) || 1,
    };
  }

  static async getMovementById(id: string, storeId: string) {
    const t = await prisma.inventoryTransaction.findFirst({
      where: { id, storeId },
      include: {
        store: { select: { name: true } },
        product: { select: { name: true, sku: true } },
        variant: { select: { name: true } },
        createdBy: { select: { name: true, email: true } },
      },
    });

    if (!t) return null;

    const qty = Number(t.quantity);
    const unitCost = Number(t.unitCost);

    return {
      id: t.id,
      storeId: t.storeId,
      storeName: t.store.name,
      productId: t.productId,
      productName: t.product.name,
      sku: t.product.sku,
      variantId: t.variantId,
      variantName: t.variant?.name || undefined,
      type: t.type,
      typeLabel: t.type.replace(/_/g, " "),
      quantity: qty,
      previousQuantity: Number(t.previousQuantity),
      newQuantity: Number(t.newQuantity),
      unitCost,
      totalCost: Math.abs(qty) * unitCost,
      referenceType: t.referenceType,
      referenceId: t.referenceId,
      reason: t.reason,
      notes: t.notes,
      createdById: t.createdById,
      createdByName: t.createdBy?.name || "System",
      createdAt: t.createdAt.toISOString(),
    };
  }
}

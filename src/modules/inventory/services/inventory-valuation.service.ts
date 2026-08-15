import { prisma } from "@/lib/prisma";
import { InventoryValuationSummary } from "@/types/inventory.types";
import { getStockStatus } from "../utils/stock-status";

export class InventoryValuationService {
  /**
   * Calculates real-time inventory valuation and category metrics using Weighted Average Cost.
   */
  static async getValuationSummary(storeId: string): Promise<InventoryValuationSummary> {
    const records = await prisma.inventory.findMany({
      where: {
        storeId,
        product: { deletedAt: null },
      },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            minimumStock: true,
            reorderQuantity: true,
            category: { select: { id: true, name: true } },
          },
        },
      },
    });

    let totalQuantityOnHand = 0;
    let totalQuantityAvailable = 0;
    let totalValuationAmount = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;
    let criticalStockCount = 0;

    const categoryMap = new Map<string, { categoryName: string; itemCount: number; totalQuantity: number; valuation: number }>();

    records.forEach((inv) => {
      const onHand = Number(inv.quantity);
      const reserved = Number(inv.reservedQuantity);
      const available = onHand - reserved;
      const avgCost = Number(inv.averageCost);
      const valuation = onHand * avgCost;

      totalQuantityOnHand += onHand;
      totalQuantityAvailable += available;
      totalValuationAmount += valuation;

      const status = getStockStatus(available, Number(inv.product.minimumStock), Number(inv.product.reorderQuantity));
      if (status === "LOW_STOCK") lowStockCount++;
      if (status === "CRITICAL") criticalStockCount++;
      if (status === "OUT_OF_STOCK" || status === "NEGATIVE") outOfStockCount++;

      const catId = inv.product.category?.id || "uncategorized";
      const catName = inv.product.category?.name || "Uncategorized";

      const existingCat = categoryMap.get(catId) || { categoryName: catName, itemCount: 0, totalQuantity: 0, valuation: 0 };
      categoryMap.set(catId, {
        categoryName: catName,
        itemCount: existingCat.itemCount + 1,
        totalQuantity: existingCat.totalQuantity + onHand,
        valuation: existingCat.valuation + valuation,
      });
    });

    const categoryBreakdown = Array.from(categoryMap.entries()).map(([catId, data]) => ({
      categoryId: catId,
      categoryName: data.categoryName,
      itemCount: data.itemCount,
      totalQuantity: data.totalQuantity,
      valuation: data.valuation,
    }));

    return {
      totalItemsCount: records.length,
      totalQuantityOnHand,
      totalQuantityAvailable,
      totalValuationAmount,
      lowStockCount,
      outOfStockCount,
      criticalStockCount,
      categoryBreakdown,
    };
  }
}

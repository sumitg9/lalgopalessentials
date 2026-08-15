import { prisma } from "@/lib/prisma";

export interface ConsistencyCheckIssue {
  storeId: string;
  productId: string;
  sku: string;
  productName: string;
  recordedQuantity: number;
  calculatedMovementSum: number;
  discrepancy: number;
}

export class InventoryConsistencyService {
  /**
   * Diagnostic verification service comparing recorded `Inventory.quantity`
   * against the mathematical SUM of all historical `InventoryTransaction` movements.
   */
  static async verifyInventoryConsistency(storeId: string): Promise<{
    isConsistent: boolean;
    totalChecked: number;
    issuesCount: number;
    issues: ConsistencyCheckIssue[];
  }> {
    const inventories = await prisma.inventory.findMany({
      where: { storeId },
      include: {
        product: { select: { name: true, sku: true } },
      },
    });

    const issues: ConsistencyCheckIssue[] = [];

    for (const inv of inventories) {
      const recordedQty = Number(inv.quantity);

      // Sum all movement transactions for this store & product
      const movementAggregate = await prisma.inventoryTransaction.aggregate({
        where: {
          storeId,
          productId: inv.productId,
          variantId: inv.variantId || undefined,
        },
        _sum: { quantity: true },
      });

      const calculatedSum = Number(movementAggregate._sum.quantity || 0);
      const diff = recordedQty - calculatedSum;

      // Allow 0.001 floating point precision margin
      if (Math.abs(diff) > 0.001) {
        issues.push({
          storeId,
          productId: inv.productId,
          sku: inv.product.sku,
          productName: inv.product.name,
          recordedQuantity: recordedQty,
          calculatedMovementSum: calculatedSum,
          discrepancy: diff,
        });
      }
    }

    return {
      isConsistent: issues.length === 0,
      totalChecked: inventories.length,
      issuesCount: issues.length,
      issues,
    };
  }
}

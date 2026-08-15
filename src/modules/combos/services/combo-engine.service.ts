import { prisma } from "@/lib/prisma";
import { ComboEvaluationResult } from "@/types/combo.types";

export class ComboEngine {
  /**
   * Evaluates cart items against all active store combo bundle rules and calculates combo savings.
   */
  static async evaluateCartCombos(
    storeId: string,
    cartItems: { productId: string; variantId?: string | null; quantity: number; unitPrice: number }[]
  ): Promise<ComboEvaluationResult> {
    let activeCombos = [];
    try {
      activeCombos = await prisma.combo.findMany({
        where: {
          storeId,
          isActive: true,
          OR: [{ startDate: null }, { startDate: { lte: new Date() } }],
          AND: [{ OR: [{ endDate: null }, { endDate: { gte: new Date() } }] }],
        },
        orderBy: { priority: "desc" },
        include: {
          items: {
            include: {
              product: { select: { name: true } },
            },
          },
        },
      });
    } catch (_err) {
      return { totalComboSavings: 0, matchedCombos: [] };
    }

    let totalComboSavings = 0;
    const matchedCombos: {
      comboId: string;
      comboName: string;
      comboType: any;
      savings: number;
      description: string;
    }[] = [];

    for (const combo of activeCombos) {
      if (combo.comboType === "FIXED_BUNDLE" || combo.comboType === "QUANTITY_DISCOUNT") {
        let satisfiesCombo = true;
        let regularPriceSum = 0;

        for (const itemRule of combo.items) {
          const cartMatch = cartItems.find((ci) => ci.productId === itemRule.productId);
          const reqQty = Number(itemRule.quantity);
          if (!cartMatch || cartMatch.quantity < reqQty) {
            satisfiesCombo = false;
            break;
          }
          regularPriceSum += cartMatch.unitPrice * reqQty;
        }

        if (satisfiesCombo) {
          const comboPrice = Number(combo.price);
          const savings = Math.max(0, regularPriceSum - comboPrice);
          if (savings > 0) {
            totalComboSavings += savings;
            matchedCombos.push({
              comboId: combo.id,
              comboName: combo.name,
              comboType: combo.comboType,
              savings,
              description: `Bundle Offer: "${combo.name}" applied (Saved ₹${savings.toFixed(2)})`,
            });
          }
        }
      } else if (combo.comboType === "BUY_X_GET_Y") {
        const buyQty = combo.buyQuantity || 2;
        const getQty = combo.getQuantity || 1;

        for (const itemRule of combo.items) {
          const cartMatch = cartItems.find((ci) => ci.productId === itemRule.productId);
          if (cartMatch && cartMatch.quantity >= buyQty + getQty) {
            const freeItemCount = Math.floor(cartMatch.quantity / (buyQty + getQty)) * getQty;
            const savings = freeItemCount * cartMatch.unitPrice;
            if (savings > 0) {
              totalComboSavings += savings;
              matchedCombos.push({
                comboId: combo.id,
                comboName: combo.name,
                comboType: combo.comboType,
                savings,
                description: `Buy ${buyQty} Get ${getQty} Free: "${combo.name}" applied (${freeItemCount} free item/s)`,
              });
            }
          }
        }
      }
    }

    return {
      totalComboSavings,
      matchedCombos,
    };
  }

  /**
   * Stock Guard Validation: Verifies that every component item in a combo bundle has sufficient stock available.
   */
  static async validateComboStockAvailability(
    storeId: string,
    comboId: string,
    bundleQuantity: number = 1
  ): Promise<{ available: boolean; missingItem?: string }> {
    const combo = await prisma.combo.findFirst({
      where: { id: comboId, storeId },
      include: {
        items: {
          include: {
            product: {
              include: {
                inventory: { where: { storeId } },
              },
            },
          },
        },
      },
    });

    if (!combo) return { available: false, missingItem: "Combo bundle not found" };

    for (const item of combo.items) {
      const requiredQty = Number(item.quantity) * bundleQuantity;
      const inv = item.product.inventory[0];
      const availStock = inv ? Number(inv.quantity) : 0;
      if (availStock < requiredQty) {
        return {
          available: false,
          missingItem: `Insufficient stock for "${item.product.name}" (Required: ${requiredQty}, Available: ${availStock})`,
        };
      }
    }

    return { available: true };
  }
}

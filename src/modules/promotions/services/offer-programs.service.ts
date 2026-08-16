import { prisma } from "@/lib/prisma";
import {
  OfferProgramsSettings,
  CashbackProgramConfig,
  LoyaltyProgramConfig,
} from "@/types/promotions.types";
import { AuditService } from "@/services/audit.service";
import { resolveStoreId } from "@/lib/store-resolver";

const DEFAULT_CASHBACK_CONFIG: CashbackProgramConfig = {
  isEnabled: true,
  percentage: 5.0,
  minOrderAmount: 500,
  maxCashbackPerOrder: 100,
};

const DEFAULT_LOYALTY_CONFIG: LoyaltyProgramConfig = {
  isEnabled: true,
  pointsPerHundred: 1,
  redemptionRate: 10, // ₹10 per 100 points
  minPointsToRedeem: 100,
};

export class OfferProgramsService {
  /**
   * Retrieves active cashback and loyalty rewards settings for a store.
   */
  static async getProgramSettings(storeId: string): Promise<OfferProgramsSettings> {
    const actualStoreId = await resolveStoreId(storeId);

    const settings = await prisma.storeSetting.findMany({
      where: {
        storeId: actualStoreId,
        key: { in: ["OFFER_CASHBACK_CONFIG", "OFFER_LOYALTY_CONFIG"] },
      },
    });

    let cashback = { ...DEFAULT_CASHBACK_CONFIG };
    let loyalty = { ...DEFAULT_LOYALTY_CONFIG };

    for (const setting of settings) {
      try {
        if (setting.key === "OFFER_CASHBACK_CONFIG" && setting.value) {
          cashback = { ...cashback, ...JSON.parse(setting.value) };
        }
        if (setting.key === "OFFER_LOYALTY_CONFIG" && setting.value) {
          loyalty = { ...loyalty, ...JSON.parse(setting.value) };
        }
      } catch (_e) {
        // Fallback to defaults if JSON parse fails
      }
    }

    return { cashback, loyalty };
  }

  /**
   * Updates cashback program settings (enable/disable, %, thresholds).
   */
  static async updateCashbackProgram(
    storeId: string,
    userId: string,
    config: Partial<CashbackProgramConfig>
  ): Promise<CashbackProgramConfig> {
    const actualStoreId = await resolveStoreId(storeId);
    const current = await this.getProgramSettings(actualStoreId);
    const updated: CashbackProgramConfig = {
      ...current.cashback,
      ...config,
    };

    await prisma.storeSetting.upsert({
      where: {
        storeId_key: {
          storeId: actualStoreId,
          key: "OFFER_CASHBACK_CONFIG",
        },
      },
      create: {
        storeId: actualStoreId,
        key: "OFFER_CASHBACK_CONFIG",
        value: JSON.stringify(updated),
        type: "JSON",
      },
      update: {
        value: JSON.stringify(updated),
      },
    });

    await AuditService.logSecurityEvent({
      storeId: actualStoreId,
      userId,
      action: "CASHBACK_PROGRAM_CONFIG_UPDATE",
      entity: "StoreSetting",
      entityId: "OFFER_CASHBACK_CONFIG",
      newValues: updated as any,
    });

    return updated;
  }

  /**
   * Updates loyalty rewards program settings (enable/disable, earn rates, redemption rates).
   */
  static async updateLoyaltyProgram(
    storeId: string,
    userId: string,
    config: Partial<LoyaltyProgramConfig>
  ): Promise<LoyaltyProgramConfig> {
    const actualStoreId = await resolveStoreId(storeId);
    const current = await this.getProgramSettings(actualStoreId);
    const updated: LoyaltyProgramConfig = {
      ...current.loyalty,
      ...config,
    };

    await prisma.storeSetting.upsert({
      where: {
        storeId_key: {
          storeId: actualStoreId,
          key: "OFFER_LOYALTY_CONFIG",
        },
      },
      create: {
        storeId: actualStoreId,
        key: "OFFER_LOYALTY_CONFIG",
        value: JSON.stringify(updated),
        type: "JSON",
      },
      update: {
        value: JSON.stringify(updated),
      },
    });

    await AuditService.logSecurityEvent({
      storeId: actualStoreId,
      userId,
      action: "LOYALTY_PROGRAM_CONFIG_UPDATE",
      entity: "StoreSetting",
      entityId: "OFFER_LOYALTY_CONFIG",
      newValues: updated as any,
    });

    return updated;
  }
}

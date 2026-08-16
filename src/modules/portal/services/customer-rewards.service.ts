import { prisma } from "@/lib/prisma";
import { resolveStoreId } from "@/lib/store-resolver";
import { LoyaltyService } from "@/modules/loyalty/services/loyalty.service";
import { CashbackService } from "@/modules/rewards/services/cashback.service";

export interface RewardTransactionLedgerItem {
  id: string;
  type: string;
  points: number;
  balanceAfter: number;
  description: string;
  orderId?: string | null;
  orderNumber?: string | null;
  createdAt: string;
}

export interface RewardsDashboardDto {
  customerId: string;
  pointsBalance: number;
  monetaryValue: number; // 100 points = ₹10
  lifetimeEarned: number;
  lifetimeRedeemed: number;
  pointsExpired: number;
  tierName: string;
  earnMultiplier: number;
  recentActivity: RewardTransactionLedgerItem[];
}

export interface CashbackTransactionLedgerItem {
  id: string;
  type: string;
  amount: number;
  balanceAfter: number;
  description: string;
  orderId?: string | null;
  orderNumber?: string | null;
  createdAt: string;
}

export interface CashbackDashboardDto {
  customerId: string;
  availableBalance: number;
  lifetimeEarned: number;
  lifetimeUsed: number;
  expiredCashback: number;
  recentTransactions: CashbackTransactionLedgerItem[];
}

export class CustomerRewardsService {
  /**
   * Retrieves full loyalty rewards dashboard data with transaction ledger for a customer.
   */
  static async getRewardsDashboardData(
    customerId: string,
    storeId: string
  ): Promise<RewardsDashboardDto> {
    if (!customerId) {
      throw new Error("Customer ID is required");
    }

    const actualStoreId = await resolveStoreId(storeId);
    const account = await LoyaltyService.getAccountByCustomerId(customerId, actualStoreId);

    // 100 points = ₹10 (i.e. 1 point = ₹0.10)
    const monetaryValue = Number((account.pointsBalance * 0.1).toFixed(2));

    const transactions = await prisma.rewardTransaction.findMany({
      where: { customerId },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        order: {
          select: {
            orderNumber: true,
          },
        },
      },
    });

    const recentActivity: RewardTransactionLedgerItem[] = transactions.map((t) => ({
      id: t.id,
      type: t.type,
      points: t.points,
      balanceAfter: t.balanceAfter,
      description: t.description || (t.points > 0 ? "Points Credited" : "Points Redeemed"),
      orderId: t.orderId,
      orderNumber: t.order?.orderNumber || null,
      createdAt: t.createdAt.toISOString(),
    }));

    return {
      customerId,
      pointsBalance: account.pointsBalance,
      monetaryValue,
      lifetimeEarned: account.lifetimeEarned,
      lifetimeRedeemed: account.lifetimeRedeemed,
      pointsExpired: 0,
      tierName: account.loyaltyTier?.name || "Standard Member",
      earnMultiplier: account.loyaltyTier?.earnMultiplier ? Number(account.loyaltyTier.earnMultiplier) : 1.0,
      recentActivity,
    };
  }

  /**
   * Retrieves full cashback wallet dashboard data with transaction ledger for a customer.
   */
  static async getCashbackDashboardData(
    customerId: string
  ): Promise<CashbackDashboardDto> {
    if (!customerId) {
      throw new Error("Customer ID is required");
    }

    const account = await CashbackService.getAccountByCustomerId(customerId);

    const transactions = await prisma.cashbackTransaction.findMany({
      where: { customerId },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        order: {
          select: {
            orderNumber: true,
          },
        },
      },
    });

    const recentTransactions: CashbackTransactionLedgerItem[] = transactions.map((t) => ({
      id: t.id,
      type: t.type,
      amount: Number(t.amount),
      balanceAfter: Number(t.balanceAfter),
      description: t.description || (Number(t.amount) > 0 ? "Cashback Credited" : "Cashback Used"),
      orderId: t.orderId,
      orderNumber: t.order?.orderNumber || null,
      createdAt: t.createdAt.toISOString(),
    }));

    return {
      customerId,
      availableBalance: account.balance,
      lifetimeEarned: account.lifetimeEarned,
      lifetimeUsed: account.lifetimeUsed,
      expiredCashback: 0,
      recentTransactions,
    };
  }
}

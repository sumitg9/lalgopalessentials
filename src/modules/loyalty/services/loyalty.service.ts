import { prisma } from "@/lib/prisma";
import { RewardTransactionType } from "@prisma/client";
import {
  LoyaltyAccountDetail,
  LoyaltyTransactionItem,
  LoyaltyFilterParams,
  LoyaltyTransactionListResult,
  LoyaltySummaryStats,
  LoyaltyAdjustmentInput,
} from "@/types/loyalty.types";
import { AuditService } from "@/services/audit.service";

export class LoyaltyService {
  /**
   * Retrieves or creates a customer's RewardAccount for a store.
   */
  static async getAccountByCustomerId(customerId: string, storeId: string) {
    let account = await prisma.rewardAccount.findUnique({
      where: { customerId },
      include: {
        customer: { select: { name: true, phone: true, email: true } },
        loyaltyTier: { select: { name: true, earnMultiplier: true } },
      },
    });

    if (!account) {
      account = await prisma.rewardAccount.create({
        data: { customerId },
        include: {
          customer: { select: { name: true, phone: true, email: true } },
          loyaltyTier: { select: { name: true, earnMultiplier: true } },
        },
      });
    }

    return account;
  }

  /**
   * Calculates points earned on net eligible sales amount (₹100 net spent = 1 point).
   */
  static calculateEarnedPoints(netAmount: number, multiplier: number = 1.0): number {
    if (!netAmount || netAmount <= 0) return 0;
    const basePoints = Math.floor(netAmount / 100);
    return Math.floor(basePoints * multiplier);
  }

  /**
   * Awards points for a completed sales order with idempotency protection.
   */
  static async earnPointsForOrder(storeId: string, customerId: string, orderId: string, netAmount: number) {
    if (!customerId || netAmount <= 0) return null;

    // Idempotency check: prevent duplicate EARN entry for same orderId
    const existingEarn = await prisma.rewardTransaction.findFirst({
      where: { customerId, orderId, type: "EARN" },
    });
    if (existingEarn) return existingEarn;

    const account = await this.getAccountByCustomerId(customerId, storeId);
    const multiplier = account.loyaltyTier ? Number(account.loyaltyTier.earnMultiplier) : 1.0;
    const pointsToEarn = this.calculateEarnedPoints(netAmount, multiplier);

    if (pointsToEarn <= 0) return null;

    const newBalance = account.pointsBalance + pointsToEarn;
    const newLifetime = account.lifetimeEarned + pointsToEarn;

    return prisma.$transaction(async (tx) => {
      await tx.rewardAccount.update({
        where: { id: account.id },
        data: {
          pointsBalance: newBalance,
          lifetimeEarned: newLifetime,
        },
      });

      return tx.rewardTransaction.create({
        data: {
          customerId,
          orderId,
          type: "EARN",
          points: pointsToEarn,
          balanceAfter: newBalance,
          description: `Earned ${pointsToEarn} points on order total ₹${netAmount.toFixed(2)}`,
        },
      });
    });
  }

  /**
   * Redeems points for an order at POS checkout (100 points = ₹10 discount).
   */
  static async redeemPointsForOrder(storeId: string, customerId: string, orderId: string, pointsToRedeem: number) {
    if (!customerId || pointsToRedeem < 100) {
      throw new Error("Minimum 100 reward points required for redemption");
    }

    const account = await this.getAccountByCustomerId(customerId, storeId);
    if (account.pointsBalance < pointsToRedeem) {
      throw new Error(`Insufficient reward points balance (Available: ${account.pointsBalance}, Requested: ${pointsToRedeem})`);
    }

    const newBalance = account.pointsBalance - pointsToRedeem;
    const newLifetimeRedeemed = account.lifetimeRedeemed + pointsToRedeem;
    const rewardDiscount = (pointsToRedeem / 100) * 10; // 100 pts = ₹10

    return prisma.$transaction(async (tx) => {
      await tx.rewardAccount.update({
        where: { id: account.id },
        data: {
          pointsBalance: newBalance,
          lifetimeRedeemed: newLifetimeRedeemed,
        },
      });

      const txn = await tx.rewardTransaction.create({
        data: {
          customerId,
          orderId,
          type: "REDEEM",
          points: -pointsToRedeem,
          balanceAfter: newBalance,
          description: `Redeemed ${pointsToRedeem} points for ₹${rewardDiscount.toFixed(2)} reward discount`,
        },
      });

      return { txn, rewardDiscount };
    });
  }

  /**
   * Reverses earned points when an order is cancelled or refunded.
   */
  static async reversePointsForRefund(storeId: string, customerId: string, orderId: string, pointsToReverse: number) {
    if (!customerId || pointsToReverse <= 0) return null;

    const account = await this.getAccountByCustomerId(customerId, storeId);
    const newBalance = Math.max(0, account.pointsBalance - pointsToReverse);

    return prisma.$transaction(async (tx) => {
      await tx.rewardAccount.update({
        where: { id: account.id },
        data: { pointsBalance: newBalance },
      });

      return tx.rewardTransaction.create({
        data: {
          customerId,
          orderId,
          type: "REFUND_REVERSAL",
          points: -pointsToReverse,
          balanceAfter: newBalance,
          description: `Reversed ${pointsToReverse} points due to order refund/cancellation`,
        },
      });
    });
  }

  /**
   * Manual points adjustment by authorized staff.
   */
  static async adjustPointsManually(storeId: string, userId: string, input: LoyaltyAdjustmentInput) {
    const account = await this.getAccountByCustomerId(input.customerId, storeId);
    const pts = Math.abs(input.points);
    const isCredit = input.type === "BONUS" || (input.type === "ADJUSTMENT" && input.points > 0);

    const newBalance = isCredit ? account.pointsBalance + pts : Math.max(0, account.pointsBalance - pts);
    const pointsDelta = isCredit ? pts : -pts;

    const txn = await prisma.$transaction(async (tx) => {
      await tx.rewardAccount.update({
        where: { id: account.id },
        data: {
          pointsBalance: newBalance,
          lifetimeEarned: isCredit ? account.lifetimeEarned + pts : account.lifetimeEarned,
        },
      });

      return tx.rewardTransaction.create({
        data: {
          customerId: input.customerId,
          type: input.type as RewardTransactionType,
          points: pointsDelta,
          balanceAfter: newBalance,
          description: `Staff Adjustment: ${input.reason}`,
        },
      });
    });

    await AuditService.logSecurityEvent({
      storeId,
      userId,
      action: "LOYALTY_ADJUSTMENT",
      entity: "RewardAccount",
      entityId: account.id,
      newValues: { pointsDelta, newBalance, reason: input.reason },
    });

    return txn;
  }

  /**
   * Retrieves paginated list of loyalty transactions for a store.
   */
  static async listTransactions(storeId: string, params: LoyaltyFilterParams = {}): Promise<LoyaltyTransactionListResult> {
    const page = Math.max(1, params.page || 1);
    const pageSize = Math.min(100, Math.max(1, params.pageSize || 10));
    const skip = (page - 1) * pageSize;

    const where: any = {
      customer: { storeId },
    };

    if (params.type && params.type !== "ALL") {
      where.type = params.type;
    }

    if (params.search) {
      where.customer.OR = [
        { name: { contains: params.search.trim(), mode: "insensitive" } },
        { phone: { contains: params.search.trim() } },
      ];
    }

    const [total, records] = await Promise.all([
      prisma.rewardTransaction.count({ where }),
      prisma.rewardTransaction.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: "desc" },
        include: {
          customer: { select: { name: true } },
        },
      }),
    ]);

    const items: LoyaltyTransactionItem[] = records.map((r) => ({
      id: r.id,
      customerId: r.customerId,
      customerName: r.customer.name,
      orderId: r.orderId,
      type: r.type,
      points: r.points,
      balanceAfter: r.balanceAfter,
      description: r.description,
      createdAt: r.createdAt.toISOString(),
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
   * Calculates overall store loyalty statistics.
   */
  static async getLoyaltySummaryStats(storeId: string): Promise<LoyaltySummaryStats> {
    const accounts = await prisma.rewardAccount.findMany({
      where: { customer: { storeId } },
    });

    let totalPointsIssued = 0;
    let totalPointsRedeemed = 0;
    let netOutstandingPoints = 0;

    accounts.forEach((a) => {
      totalPointsIssued += a.lifetimeEarned;
      totalPointsRedeemed += a.lifetimeRedeemed;
      netOutstandingPoints += a.pointsBalance;
    });

    const totalRewardDiscountGiven = (totalPointsRedeemed / 100) * 10;

    return {
      totalMembers: accounts.length,
      totalPointsIssued,
      totalPointsRedeemed,
      netOutstandingPoints,
      totalRewardDiscountGiven,
    };
  }
}

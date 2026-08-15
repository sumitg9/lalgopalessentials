import { RewardTransactionType } from "@/types/prisma-enums";

export interface LoyaltySummaryStats {
  totalMembers: number;
  totalPointsIssued: number;
  totalPointsRedeemed: number;
  netOutstandingPoints: number;
  totalRewardDiscountGiven: number;
}

export interface LoyaltyAccountDetail {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  pointsBalance: number;
  lifetimeEarned: number;
  lifetimeRedeemed: number;
  tierName: string;
  createdAt: string;
}

export interface LoyaltyTransactionItem {
  id: string;
  customerId: string;
  customerName: string;
  orderId?: string | null;
  type: RewardTransactionType;
  points: number;
  balanceAfter: number;
  description?: string | null;
  createdAt: string;
}

export interface LoyaltyFilterParams {
  storeId?: string;
  search?: string;
  type?: RewardTransactionType | "ALL";
  page?: number;
  pageSize?: number;
}

export interface LoyaltyTransactionListResult {
  items: LoyaltyTransactionItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface LoyaltyAdjustmentInput {
  customerId: string;
  points: number;
  type: "BONUS" | "ADJUSTMENT" | "EXPIRED";
  reason: string;
}

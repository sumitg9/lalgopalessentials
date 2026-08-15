"use server";

import { LoyaltyService } from "../services/loyalty.service";
import { LoyaltyFilterParams, LoyaltyAdjustmentInput } from "@/types/loyalty.types";

export async function getLoyaltySummaryStatsAction(storeId: string) {
  return await LoyaltyService.getLoyaltySummaryStats(storeId);
}

export async function listTransactionsAction(storeId: string, params: LoyaltyFilterParams = {}) {
  return await LoyaltyService.listTransactions(storeId, params);
}

export async function adjustPointsManuallyAction(storeId: string, staffUserId: string, input: LoyaltyAdjustmentInput) {
  return await LoyaltyService.adjustPointsManually(storeId, staffUserId, input);
}

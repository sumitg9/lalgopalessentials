"use server";

import { InventoryService } from "../services/inventory.service";
import { InventoryValuationService } from "../services/inventory-valuation.service";
import { InventoryFilterParams, StockAdjustmentInput, StoreTransferInput } from "@/types/inventory.types";

export async function getInventoryListAction(storeId: string, params: InventoryFilterParams) {
  return await InventoryService.getInventoryList(storeId, params);
}

export async function getValuationSummaryAction(storeId: string) {
  return await InventoryValuationService.getValuationSummary(storeId);
}

export async function adjustStockAction(storeId: string, userId: string, input: StockAdjustmentInput) {
  return await InventoryService.adjustStock(storeId, userId, input);
}

export async function transferStockAction(userId: string, input: StoreTransferInput) {
  return await InventoryService.transferStock(userId, input);
}

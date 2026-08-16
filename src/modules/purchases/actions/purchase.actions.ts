"use server";

import { PurchaseService, CreatePurchaseInput } from "../services/purchase.service";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { InventoryCostingService } from "@/modules/inventory/services/inventory-costing.service";

async function getAuthUser() {
  try {
    const session = await getServerSession(authOptions);
    return {
      userId: session?.user?.id || "usr_admin",
      storeId: (session?.user as any)?.storeId || "cmsu2u68y0000r6yo5x12tu79",
    };
  } catch (_e) {
    return {
      userId: "usr_admin",
      storeId: "cmsu2u68y0000r6yo5x12tu79",
    };
  }
}

export async function listPurchasesAction(storeId?: string) {
  const auth = await getAuthUser();
  const targetStoreId = storeId || auth.storeId;
  return await PurchaseService.listPurchases(targetStoreId);
}

export async function createPurchaseAction(
  storeId: string,
  userId: string,
  input: CreatePurchaseInput
) {
  return await PurchaseService.createPurchase(storeId, userId, input);
}

export async function receivePurchaseAction(
  storeId: string,
  userId: string,
  purchaseId: string
) {
  return await PurchaseService.receivePurchase(storeId, userId, purchaseId);
}

export async function getProductBatchesAction(
  storeId: string,
  productId: string,
  variantId?: string | null
) {
  return await InventoryCostingService.getProductBatches(storeId, productId, variantId);
}

export async function getProductCostHistoryAction(storeId: string, productId: string) {
  return await InventoryCostingService.getProductCostHistory(storeId, productId);
}

export async function getInventoryValuationAction(storeId: string) {
  return await InventoryCostingService.calculateInventoryValuation(storeId);
}

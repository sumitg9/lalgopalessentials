"use server";

import { SettingsService, StoreSettingsData } from "../services/settings.service";
import { revalidatePath } from "next/cache";

export async function getStoreSettingsAction(storeId: string): Promise<StoreSettingsData> {
  return await SettingsService.getStoreSettings(storeId);
}

export async function isGstBillingEnabledAction(storeId: string): Promise<boolean> {
  return await SettingsService.isGstBillingEnabled(storeId);
}

export async function updateStoreSettingsAction(
  storeId: string,
  userId: string,
  data: Partial<StoreSettingsData>
): Promise<StoreSettingsData> {
  const result = await SettingsService.updateStoreSettings(storeId, userId, data);
  revalidatePath("/settings");
  revalidatePath("/pos");
  return result;
}

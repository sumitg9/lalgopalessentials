"use server";

import { FeatureService, EffectiveFeatureState } from "../services/feature.service";
import { revalidatePath } from "next/cache";

export async function listFeaturesAction(storeId: string): Promise<EffectiveFeatureState[]> {
  return await FeatureService.getAllEffectiveFeatures(storeId);
}

export async function getFeatureStateAction(storeId: string, featureKey: string): Promise<EffectiveFeatureState> {
  return await FeatureService.getEffectiveFeatureState(storeId, featureKey);
}

function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch (_err) {
    // Non-blocking in non-request contexts
  }
}

export async function setFeatureStateAction(
  storeId: string,
  userId: string,
  featureKey: string,
  enabled: boolean,
  config?: Record<string, any>
): Promise<EffectiveFeatureState> {
  const result = await FeatureService.setFeatureState(storeId, userId, featureKey, enabled, config);
  safeRevalidate("/settings/features");
  safeRevalidate("/dashboard");
  safeRevalidate("/pos");
  return result;
}

export async function toggleFeatureAction(
  storeId: string,
  userId: string,
  featureKey: string
): Promise<EffectiveFeatureState> {
  const result = await FeatureService.toggleFeature(storeId, userId, featureKey);
  safeRevalidate("/settings/features");
  safeRevalidate("/dashboard");
  safeRevalidate("/pos");
  return result;
}

export async function resetFeaturesToDefaultAction(storeId: string, userId: string): Promise<void> {
  await FeatureService.resetFeaturesToDefault(storeId, userId);
  safeRevalidate("/settings/features");
  safeRevalidate("/dashboard");
  safeRevalidate("/pos");
}

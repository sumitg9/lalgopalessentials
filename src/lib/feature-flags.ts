import { features, resolveCanonicalFeatureKey } from "@/config/features.config";
import { FEATURE_CATALOG } from "@/modules/features/config/feature-catalog";
import { FeatureKey, PermissionString, UserSession } from "@/types";
import { userHasPermission } from "./auth-guards";

/**
 * Checks whether a specific feature module is currently enabled in the application.
 * Supports both short alias keys ('pos', 'rewards', 'combos') and canonical keys ('pos_terminal', 'loyalty_rewards').
 */
export function isFeatureEnabled(featureKey: FeatureKey | string): boolean {
  // Check short alias mapping
  if (featureKey in features) {
    return Boolean(features[featureKey as FeatureKey]);
  }

  const canonicalKey = resolveCanonicalFeatureKey(featureKey);
  const def = FEATURE_CATALOG[canonicalKey];
  if (def) {
    return def.defaultEnabled;
  }

  return true;
}

/**
 * Checks if a user has a specific permission based on session permissions or role inheritance.
 */
export function hasPermission(
  user: UserSession | null | undefined,
  permission?: PermissionString | string
): boolean {
  return userHasPermission(user, permission);
}

/**
 * Evaluates whether a user can access a module based on feature toggle AND permission checks.
 */
export function canAccessModule(
  user: UserSession | null | undefined,
  moduleKey: FeatureKey | string,
  requiredPermission?: PermissionString | string
): boolean {
  if (!isFeatureEnabled(moduleKey)) {
    return false;
  }
  if (requiredPermission && !hasPermission(user, requiredPermission)) {
    return false;
  }
  return true;
}

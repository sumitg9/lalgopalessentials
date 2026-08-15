import { features } from "@/config/features.config";
import { FeatureKey, PermissionString, UserSession } from "@/types";
import { userHasPermission } from "./auth-guards";

/**
 * Checks whether a specific feature module is currently enabled in the application.
 */
export function isFeatureEnabled(featureKey: FeatureKey): boolean {
  if (!(featureKey in features)) {
    return false;
  }
  return Boolean(features[featureKey]);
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
  moduleKey: FeatureKey,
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

import { FeatureConfig, FeatureKey } from "@/types";
import { FEATURE_CATALOG } from "@/modules/features/config/feature-catalog";

/**
 * Key mapping between short alias keys and canonical feature catalog keys.
 */
export const FEATURE_KEY_ALIASES: Record<string, string> = {
  products: "product_catalog",
  inventory: "inventory_management",
  barcode: "barcode_system",
  pos: "pos_terminal",
  orders: "orders_management",
  customers: "customer_management",
  rewards: "loyalty_rewards",
  coupons: "discounts_coupons",
  discounts: "discounts_coupons",
  offers: "discounts_coupons",
  combos: "combo_pricing",
  suppliers: "suppliers_purchases",
  purchases: "suppliers_purchases",
  reports: "reports_analytics",
  notifications: "audit_logging",
  settings: "store_settings",
};

/**
 * Centralized Feature Flags Configuration for Lalgopal Essentials POS & Management System.
 */
export const defaultFeatures: FeatureConfig = {
  products: true,
  inventory: true,
  barcode: true,
  pos: true,
  orders: true,
  customers: true,
  rewards: true,
  coupons: true,
  discounts: true,
  offers: true,
  combos: true,
  suppliers: true,
  purchases: true,
  reports: true,
  notifications: true,
  settings: true,
};

export const features: FeatureConfig = { ...defaultFeatures };

export function resolveCanonicalFeatureKey(key: string): string {
  return FEATURE_KEY_ALIASES[key] || key;
}

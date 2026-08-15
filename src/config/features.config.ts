import { FeatureConfig } from "@/types";

/**
 * Centralized Feature Flags Configuration for Lalgopal Essentials POS & Management System.
 * Every major feature module can be toggled on/off independently here or overridden via environment variables.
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

import { CouponType, DiscountType } from "@/types/prisma-enums";

export type CouponErrorCode =
  | "COUPON_NOT_FOUND"
  | "COUPON_INACTIVE"
  | "COUPON_EXPIRED"
  | "COUPON_NOT_STARTED"
  | "MINIMUM_ORDER_NOT_MET"
  | "USAGE_LIMIT_REACHED"
  | "CUSTOMER_LIMIT_REACHED"
  | "CUSTOMER_NOT_ELIGIBLE"
  | "STORE_MISMATCH";

export interface CouponValidationResult {
  valid: boolean;
  code: string;
  couponId?: string;
  type?: CouponType;
  value?: number;
  discountAmount: number;
  minPurchase?: number;
  maxDiscount?: number | null;
  errorCode?: CouponErrorCode;
  message: string;
}

export interface PromotionPricingResult {
  subtotal: number;
  itemDiscountTotal: number;
  comboDiscountTotal: number;
  couponDiscountTotal: number;
  totalDiscount: number;
  taxableAmount: number;
  taxTotal: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  roundOff: number;
  grandTotal: number;
  appliedCouponCode?: string | null;
  appliedPromotions: {
    id: string;
    name: string;
    discountAmount: number;
  }[];
}

export interface CouponListItem {
  id: string;
  code: string;
  type: CouponType;
  value: number;
  minPurchase: number;
  maxDiscount?: number | null;
  startDate: string;
  endDate: string;
  usageLimit?: number | null;
  usageCount: number;
  perCustomerLimit?: number | null;
  isActive: boolean;
  createdAt: string;
}

export interface CouponFormValues {
  code: string;
  type: CouponType;
  value: number;
  minPurchase: number;
  maxDiscount?: number;
  startDate: string;
  endDate: string;
  usageLimit?: number;
  perCustomerLimit?: number;
  isActive: boolean;
}

export interface PromotionListItem {
  id: string;
  name: string;
  type: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
  createdAt: string;
}

export interface ComboListItem {
  id: string;
  name: string;
  sku: string;
  price: number;
  startDate?: string | null;
  endDate?: string | null;
  isActive: boolean;
  items: {
    productId: string;
    productName: string;
    quantity: number;
  }[];
  createdAt: string;
}

export interface ComboFormValues {
  name: string;
  sku: string;
  price: number;
  startDate?: string;
  endDate?: string;
  isActive: boolean;
  items: {
    productId: string;
    quantity: number;
  }[];
}

export interface DiscountListItem {
  id: string;
  name: string;
  type: "PERCENTAGE" | "FIXED_AMOUNT";
  value: number;
  startDate: string;
  endDate: string;
  priority: number;
  isActive: boolean;
  createdAt: string;
}

export interface DiscountFormValues {
  name: string;
  type: "PERCENTAGE" | "FIXED_AMOUNT";
  value: number;
  startDate: string;
  endDate: string;
  priority?: number;
  isActive: boolean;
}

export interface CashbackProgramConfig {
  isEnabled: boolean;
  percentage: number;
  minOrderAmount: number;
  maxCashbackPerOrder: number;
}

export interface LoyaltyProgramConfig {
  isEnabled: boolean;
  pointsPerHundred: number;
  redemptionRate: number;
  minPointsToRedeem: number;
}

export interface OfferProgramsSettings {
  cashback: CashbackProgramConfig;
  loyalty: LoyaltyProgramConfig;
}

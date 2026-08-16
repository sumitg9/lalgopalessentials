export const RoleName = {
  SUPER_ADMIN: "SUPER_ADMIN",
  STORE_ADMIN: "STORE_ADMIN",
  STORE_MANAGER: "STORE_MANAGER",
  CASHIER: "CASHIER",
  INVENTORY_MANAGER: "INVENTORY_MANAGER",
  ACCOUNTANT: "ACCOUNTANT",
  CUSTOMER: "CUSTOMER",
} as const;
export type RoleName = (typeof RoleName)[keyof typeof RoleName];

export const OrderStatus = {
  DRAFT: "DRAFT",
  HELD: "HELD",
  PENDING: "PENDING",
  CONFIRMED: "CONFIRMED",
  PROCESSING: "PROCESSING",
  PACKED: "PACKED",
  READY_FOR_PICKUP: "READY_FOR_PICKUP",
  OUT_FOR_DELIVERY: "OUT_FOR_DELIVERY",
  DELIVERED: "DELIVERED",
  COMPLETED: "COMPLETED",
  CANCELLED: "CANCELLED",
  VOIDED: "VOIDED",
  RETURNED: "RETURNED",
  PARTIALLY_RETURNED: "PARTIALLY_RETURNED",
  PARTIALLY_REFUNDED: "PARTIALLY_REFUNDED",
  REFUNDED: "REFUNDED",
} as const;
export type OrderStatus = (typeof OrderStatus)[keyof typeof OrderStatus];

export const OrderSource = {
  POS: "POS",
  CUSTOMER_PORTAL: "CUSTOMER_PORTAL",
  ONLINE: "ONLINE",
  PHONE: "PHONE",
  ADMIN: "ADMIN",
  MANUAL: "MANUAL",
  OTHER: "OTHER",
} as const;
export type OrderSource = (typeof OrderSource)[keyof typeof OrderSource];

export const OrderChannel = {
  IN_STORE: "IN_STORE",
  ONLINE_PICKUP: "ONLINE_PICKUP",
  ONLINE_DELIVERY: "ONLINE_DELIVERY",
  ONLINE: "ONLINE",
  DELIVERY: "DELIVERY",
  PICKUP: "PICKUP",
} as const;
export type OrderChannel = (typeof OrderChannel)[keyof typeof OrderChannel];

export const PaymentStatus = {
  UNPAID: "UNPAID",
  PENDING: "PENDING",
  AUTHORIZED: "AUTHORIZED",
  PARTIAL: "PARTIAL",
  PAID: "PAID",
  FAILED: "FAILED",
  REFUNDED: "REFUNDED",
  PARTIALLY_REFUNDED: "PARTIALLY_REFUNDED",
} as const;
export type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus];

export const PaymentMethod = {
  CASH: "CASH",
  CARD: "CARD",
  UPI: "UPI",
  WALLET: "WALLET",
  CASHBACK: "CASHBACK",
  NET_BANKING: "NET_BANKING",
  BANK_TRANSFER: "BANK_TRANSFER",
  CREDIT: "CREDIT",
  OTHER: "OTHER",
} as const;
export type PaymentMethod = (typeof PaymentMethod)[keyof typeof PaymentMethod];

export const CashbackTransactionType = {
  EARNED: "EARNED",
  USED: "USED",
  EXPIRED: "EXPIRED",
  REFUNDED: "REFUNDED",
  ADJUSTED: "ADJUSTED",
} as const;
export type CashbackTransactionType = (typeof CashbackTransactionType)[keyof typeof CashbackTransactionType];

export const InventoryTransactionType = {
  OPENING_STOCK: "OPENING_STOCK",
  PURCHASE: "PURCHASE",
  SALE: "SALE",
  SALE_RETURN: "SALE_RETURN",
  PURCHASE_RETURN: "PURCHASE_RETURN",
  ADJUSTMENT: "ADJUSTMENT",
  DAMAGE: "DAMAGE",
  EXPIRY: "EXPIRY",
  TRANSFER_IN: "TRANSFER_IN",
  TRANSFER_OUT: "TRANSFER_OUT",
  STOCK_CORRECTION: "STOCK_CORRECTION",
  MANUAL_INCREASE: "MANUAL_INCREASE",
  MANUAL_DECREASE: "MANUAL_DECREASE",
  LOSS: "LOSS",
  RESERVATION: "RESERVATION",
  RELEASE: "RELEASE",
} as const;
export type InventoryTransactionType = (typeof InventoryTransactionType)[keyof typeof InventoryTransactionType];

export const DiscountType = {
  PERCENTAGE: "PERCENTAGE",
  FIXED_AMOUNT: "FIXED_AMOUNT",
} as const;
export type DiscountType = (typeof DiscountType)[keyof typeof DiscountType];

export const CouponType = {
  PERCENTAGE: "PERCENTAGE",
  FIXED_AMOUNT: "FIXED_AMOUNT",
} as const;
export type CouponType = (typeof CouponType)[keyof typeof CouponType];

export const RewardTransactionType = {
  EARN: "EARN",
  REDEEM: "REDEEM",
  BONUS: "BONUS",
  EXPIRED: "EXPIRED",
  ADJUSTMENT: "ADJUSTMENT",
  REFUND_REVERSAL: "REFUND_REVERSAL",
} as const;
export type RewardTransactionType = (typeof RewardTransactionType)[keyof typeof RewardTransactionType];

export const PurchaseStatus = {
  DRAFT: "DRAFT",
  ORDERED: "ORDERED",
  RECEIVED: "RECEIVED",
  PARTIALLY_RECEIVED: "PARTIALLY_RECEIVED",
  CANCELLED: "CANCELLED",
} as const;
export type PurchaseStatus = (typeof PurchaseStatus)[keyof typeof PurchaseStatus];

export const ReturnStatus = {
  PENDING: "PENDING",
  APPROVED: "APPROVED",
  COMPLETED: "COMPLETED",
  REJECTED: "REJECTED",
} as const;
export type ReturnStatus = (typeof ReturnStatus)[keyof typeof ReturnStatus];

export const BarcodeType = {
  EAN13: "EAN13",
  EAN8: "EAN8",
  UPC_A: "UPC_A",
  UPC_E: "UPC_E",
  CODE128: "CODE128",
  CODE39: "CODE39",
  ITF14: "ITF14",
  QR_CODE: "QR_CODE",
  INTERNAL: "INTERNAL",
  CUSTOM: "CUSTOM",
} as const;
export type BarcodeType = (typeof BarcodeType)[keyof typeof BarcodeType];

export const SettingType = {
  STRING: "STRING",
  NUMBER: "NUMBER",
  BOOLEAN: "BOOLEAN",
  JSON: "JSON",
} as const;
export type SettingType = (typeof SettingType)[keyof typeof SettingType];

export const CustomerStatus = {
  ACTIVE: "ACTIVE",
  INACTIVE: "INACTIVE",
  BLOCKED: "BLOCKED",
} as const;
export type CustomerStatus = (typeof CustomerStatus)[keyof typeof CustomerStatus];

export const CustomerType = {
  INDIVIDUAL: "INDIVIDUAL",
  BUSINESS: "BUSINESS",
} as const;
export type CustomerType = (typeof CustomerType)[keyof typeof CustomerType];

export const ComboType = {
  FIXED_BUNDLE: "FIXED_BUNDLE",
  QUANTITY_DISCOUNT: "QUANTITY_DISCOUNT",
  BUY_X_GET_Y: "BUY_X_GET_Y",
  MULTI_BUY: "MULTI_BUY",
} as const;
export type ComboType = (typeof ComboType)[keyof typeof ComboType];

export const RegisterStatus = {
  OPEN: "OPEN",
  CLOSED: "CLOSED",
} as const;
export type RegisterStatus = (typeof RegisterStatus)[keyof typeof RegisterStatus];

export const CashMovementType = {
  CASH_IN: "CASH_IN",
  CASH_OUT: "CASH_OUT",
} as const;
export type CashMovementType = (typeof CashMovementType)[keyof typeof CashMovementType];

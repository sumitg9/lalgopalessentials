import { OrderChannel, OrderSource, OrderStatus, PaymentMethod, PaymentStatus, CashbackTransactionType } from "./prisma-enums";

export interface CustomerRegisterInput {
  storeId?: string;
  name: string;
  email: string;
  phone?: string;
  password: string;
  confirmPassword: string;
}

export interface CustomerProfileDto {
  id: string;
  userId: string;
  storeId: string;
  customerCode?: string;
  name: string;
  email?: string;
  phone: string;
  customerType: string;
  status: string;
  createdAt: string;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
}

export interface CustomerProfile {
  id: string;
  storeId: string;
  userId?: string | null;
  name: string;
  phone: string;
  email?: string | null;
  avatarUrl?: string | null;
  status: string;
  dateOfBirth?: string | null;
  communicationPreferences?: {
    sms?: boolean;
    email?: boolean;
    whatsapp?: boolean;
  } | null;
  createdAt: string;
}

export interface CustomerAddressDto {
  id: string;
  customerId: string;
  label: string; // HOME, WORK, OTHER
  name?: string | null;
  phone?: string | null;
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  landmark?: string | null;
  isDefault: boolean;
  createdAt: string;
}

export interface CartItemDto {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  variantId?: string | null;
  variantName?: string | null;
  quantity: number;
  unitPrice: number;
  mrp: number;
  lineTotal: number;
  imageUrl?: string | null;
  availableStock: number;
  isAvailable: boolean;
}

export interface CartDto {
  id: string;
  storeId: string;
  customerId: string;
  items: CartItemDto[];
  itemCount: number;
  totalQuantity: number;
  subtotal: number;
  updatedAt: string;
}

export interface CashbackAccountDto {
  id: string;
  customerId: string;
  balance: number;
  lifetimeEarned: number;
  lifetimeUsed: number;
  updatedAt: string;
}

export interface CashbackTransactionDto {
  id: string;
  customerId: string;
  orderId?: string | null;
  type: CashbackTransactionType;
  amount: number;
  balanceAfter: number;
  description?: string | null;
  reference?: string | null;
  createdAt: string;
}

export interface PortalCheckoutCalculationInput {
  storeId: string;
  customerId: string;
  items: {
    productId: string;
    variantId?: string | null;
    quantity: number;
  }[];
  couponCode?: string;
  pointsToRedeem?: number;
  cashbackToRedeem?: number;
  deliveryAddressId?: string;
  channel?: OrderChannel;
}

export interface PortalCheckoutCalculationResult {
  subtotal: number;
  itemDiscounts: number;
  comboDiscounts: number;
  couponDiscount: number;
  couponApplied?: {
    code: string;
    discountAmount: number;
  } | null;
  rewardPointsRedeemed: number;
  rewardDiscount: number;
  cashbackRedeemed: number;
  taxAmount: number;
  deliveryFee: number;
  roundOff: number;
  finalTotal: number;
  potentialPointsToEarn: number;
  potentialCashbackToEarn: number;
  items: {
    productId: string;
    productName: string;
    sku: string;
    quantity: number;
    unitPrice: number;
    mrp: number;
    lineDiscount: number;
    lineTotal: number;
    availableStock: number;
  }[];
  isValid: boolean;
  validationErrors: string[];
}

export interface PortalCreateOrderInput {
  storeId: string;
  customerId: string;
  channel: OrderChannel;
  deliveryAddressId?: string;
  couponCode?: string;
  pointsToRedeem?: number;
  cashbackToRedeem?: number;
  paymentMethod: PaymentMethod;
  notes?: string;
  clientTransactionId?: string;
}

export interface RecentOrderSummary {
  id: string;
  orderNumber: string;
  channel: OrderChannel;
  source: OrderSource;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  total: number;
  subtotal: number;
  discount: number;
  itemCount: number;
  itemNames: string[];
  items: {
    id: string;
    productId: string;
    variantId?: string | null;
    productName: string;
    quantity: number;
    unitPrice: number;
    total: number;
  }[];
  createdAt: string;
  deliveryAddressSummary?: string | null;
  statusTimeline: {
    status: string;
    notes?: string | null;
    createdAt: string;
  }[];
}

export interface CustomerOfferDto {
  id: string;
  code?: string;
  title: string;
  description: string;
  discountType: "PERCENTAGE" | "FIXED_AMOUNT";
  discountValue: number;
  minPurchase: number;
  maxDiscount?: number | null;
  validTill: string;
  isCoupon: boolean;
}

export interface CustomerDashboardData {
  customer: CustomerProfileDto;
  wallet: {
    cashbackBalance: number;
    lifetimeCashbackEarned: number;
    lifetimeCashbackUsed: number;
    recentCashbackTransactions: CashbackTransactionDto[];
  };
  loyalty: {
    pointsBalance: number;
    monetaryValue: number; // 100 points = ₹10
    tier: "SILVER" | "GOLD" | "PLATINUM";
    lifetimeEarned: number;
    lifetimeRedeemed: number;
    recentRewardTransactions: {
      id: string;
      type: string;
      points: number;
      balanceAfter: number;
      description?: string | null;
      createdAt: string;
    }[];
  };
  activeOrders: RecentOrderSummary[];
  recentOrders: RecentOrderSummary[];
  availableOffers: CustomerOfferDto[];
  savedAddressesCount: number;
  cartItemCount: number;
}

export type StockAvailabilityStatus = "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";

export interface CustomerCatalogProductDto {
  id: string;
  storeId: string;
  name: string;
  slug: string;
  sku: string;
  description?: string | null;
  sellingPrice: number;
  mrp: number;
  discountPercentage: number;
  hasDiscount: boolean;
  unitName: string;
  category?: {
    id: string;
    name: string;
    slug: string;
  } | null;
  brand?: {
    id: string;
    name: string;
    slug: string;
  } | null;
  primaryImage?: string | null;
  images: string[];
  availability: StockAvailabilityStatus;
  isAvailable: boolean;
  hasVariants: boolean;
  variants: {
    id: string;
    name: string;
    sku: string;
    sellingPrice: number;
    mrp: number;
    discountPercentage: number;
    availability: StockAvailabilityStatus;
    isAvailable: boolean;
  }[];
}

export interface CustomerCatalogFilterParams {
  storeId?: string;
  search?: string;
  categoryId?: string;
  brandId?: string;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  onSaleOnly?: boolean;
  sortBy?: "featured" | "price_asc" | "price_desc" | "newest";
  page?: number;
  limit?: number;
}

export interface CategoryFacetDto {
  id: string;
  name: string;
  slug: string;
  productCount: number;
}

export interface BrandFacetDto {
  id: string;
  name: string;
  slug: string;
  productCount: number;
}

export interface CustomerCatalogResult {
  products: CustomerCatalogProductDto[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  facets: {
    categories: CategoryFacetDto[];
    brands: BrandFacetDto[];
    priceRange: {
      min: number;
      max: number;
    };
  };
}

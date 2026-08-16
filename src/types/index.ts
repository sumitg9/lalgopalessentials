export type FeatureKey =
  | "products"
  | "inventory"
  | "barcode"
  | "pos"
  | "orders"
  | "customers"
  | "rewards"
  | "coupons"
  | "discounts"
  | "offers"
  | "combos"
  | "suppliers"
  | "purchases"
  | "reports"
  | "notifications"
  | "settings";

export type FeatureConfig = Record<FeatureKey, boolean>;

export type RoleName =
  | "SUPER_ADMIN"
  | "STORE_ADMIN"
  | "STORE_MANAGER"
  | "CASHIER"
  | "INVENTORY_MANAGER"
  | "ACCOUNTANT"
  | "CUSTOMER";

export type PermissionString =
  // Dashboard
  | "dashboard.view"
  // Products
  | "products.view"
  | "products.create"
  | "products.update"
  | "products.delete"
  | "products.import"
  | "products.export"
  // Inventory
  | "inventory.view"
  | "inventory.adjust"
  | "inventory.transfer"
  | "inventory.export"
  // Barcode
  | "barcode.view"
  | "barcode.create"
  | "barcode.print"
  | "barcode.scan"
  // POS
  | "pos.access"
  | "pos.discount"
  | "pos.override_price"
  | "pos.hold_order"
  | "pos.cancel_order"
  | "pos.refund"
  | "pos.return"
  // Orders
  | "orders.view"
  | "orders.create"
  | "orders.update"
  | "orders.cancel"
  | "orders.return"
  | "orders.refund"
  | "orders.export"
  // Customers
  | "customers.view"
  | "customers.create"
  | "customers.update"
  | "customers.delete"
  | "customers.export"
  // Rewards
  | "rewards.view"
  | "rewards.manage"
  | "rewards.adjust"
  // Coupons
  | "coupons.view"
  | "coupons.create"
  | "coupons.update"
  | "coupons.delete"
  // Discounts
  | "discounts.view"
  | "discounts.create"
  | "discounts.update"
  | "discounts.delete"
  // Offers
  | "offers.view"
  | "offers.create"
  | "offers.update"
  | "offers.delete"
  // Combos
  | "combos.view"
  | "combos.create"
  | "combos.update"
  | "combos.delete"
  // Suppliers
  | "suppliers.view"
  | "suppliers.create"
  | "suppliers.update"
  | "suppliers.delete"
  // Purchases
  | "purchases.view"
  | "purchases.create"
  | "purchases.update"
  | "purchases.delete"
  | "purchases.receive"
  // Reports
  | "reports.view"
  | "reports.export"
  // Users
  | "users.view"
  | "users.create"
  | "users.update"
  | "users.delete"
  | "users.manage_permissions"
  // Roles
  | "roles.view"
  | "roles.create"
  | "roles.update"
  | "roles.delete"
  // Settings
  | "settings.view"
  | "settings.update"
  // Audit
  | "audit.view"
  // Customer Portal
  | "portal.access"
  | "portal.orders"
  | "portal.cart"
  | "portal.checkout"
  | "portal.profile"
  | "portal.rewards"
  | "portal.cashback";

export interface UserSession {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  image?: string | null;
  storeId: string;
  roles: RoleName[];
  permissions: string[];
  isSuperAdmin: boolean;
  isActive: boolean;
}

export interface NavItem {
  title: string;
  href: string;
  icon: string;
  featureKey?: FeatureKey;
  requiredPermission?: PermissionString;
  badge?: string;
  children?: NavItem[];
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

declare module "next-auth" {
  interface Session {
    user: UserSession;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    storeId: string;
    roles: RoleName[];
    permissions: string[];
    isSuperAdmin: boolean;
    isActive: boolean;
  }
}

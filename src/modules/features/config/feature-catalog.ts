export type FeatureCategory =
  | "Core POS & Sales"
  | "Catalog & Pricing"
  | "Inventory & Stock"
  | "Promotions & Loyalty"
  | "Customer Portal & Online"
  | "Procurement & Vendors"
  | "Analytics & Reports"
  | "Administration & System";

export type FeatureTier = "STARTER" | "PROFESSIONAL" | "ENTERPRISE";

export interface FeatureDefinition {
  key: string;
  name: string;
  description: string;
  category: FeatureCategory;
  defaultEnabled: boolean;
  tier: FeatureTier;
  dependencies: string[]; // Prerequisite feature keys that must be enabled
  permissions: string[]; // Associated RBAC permission strings
  isBeta?: boolean;
  isConfigurable?: boolean;
  defaultConfig?: Record<string, any>;
}

export const FEATURE_CATALOG: Record<string, FeatureDefinition> = {
  // --- 1. CORE POS & SALES ---
  pos_terminal: {
    key: "pos_terminal",
    name: "POS Terminal & Checkout",
    description: "Core Point-of-Sale checkout terminal, fast item scanning, multi-tender payment splits, and receipt generation.",
    category: "Core POS & Sales",
    defaultEnabled: true,
    tier: "STARTER",
    dependencies: ["product_catalog"],
    permissions: ["pos.access", "pos.checkout"],
  },
  pos_register_shifts: {
    key: "pos_register_shifts",
    name: "Cash Register & Shifts Management",
    description: "Opening/closing float counts, cash in/out drawer movements, and cash reconciliation audits.",
    category: "Core POS & Sales",
    defaultEnabled: true,
    tier: "STARTER",
    dependencies: ["pos_terminal"],
    permissions: ["pos.access", "pos.cash_drop"],
  },
  pos_custom_items: {
    key: "pos_custom_items",
    name: "Ad-Hoc / Custom Item Billed",
    description: "Allows cashiers to bill miscellaneous loose or ad-hoc items directly on POS without pre-cataloging.",
    category: "Core POS & Sales",
    defaultEnabled: true,
    tier: "STARTER",
    dependencies: ["pos_terminal"],
    permissions: ["pos.custom_item"],
  },
  orders_management: {
    key: "orders_management",
    name: "Orders & Sales Transactions History",
    description: "Complete directory of historical sales orders, payment splits, receipt reprint, and void audits.",
    category: "Core POS & Sales",
    defaultEnabled: true,
    tier: "STARTER",
    dependencies: ["pos_terminal"],
    permissions: ["orders.view"],
  },

  // --- 2. CATALOG & PRICING ---
  product_catalog: {
    key: "product_catalog",
    name: "Product & Master Catalog",
    description: "Centralized database of products, categories, sub-categories, brands, measuring units, and MRPs.",
    category: "Catalog & Pricing",
    defaultEnabled: true,
    tier: "STARTER",
    dependencies: [],
    permissions: ["products.view", "products.create"],
  },
  barcode_system: {
    key: "barcode_system",
    name: "Barcode Generation & Scanner Engine",
    description: "Automatic EAN-13 / Code-128 barcode generation, webcam scanning, and printable thermal label sheets.",
    category: "Catalog & Pricing",
    defaultEnabled: true,
    tier: "STARTER",
    dependencies: ["product_catalog"],
    permissions: ["barcode.view", "barcode.generate"],
  },
  auto_discount_markup: {
    key: "auto_discount_markup",
    name: "Auto Discount & Margin Calculator",
    description: "Real-time customer discount % vs MRP and profit markup calculation chips in catalog forms.",
    category: "Catalog & Pricing",
    defaultEnabled: true,
    tier: "STARTER",
    dependencies: ["product_catalog"],
    permissions: ["products.create", "products.edit"],
  },

  // --- 3. INVENTORY & STOCK ---
  inventory_management: {
    key: "inventory_management",
    name: "Inventory Stock Ledger & Movements",
    description: "Real-time physical stock tracking, purchase inwards, sales deductions, adjustments, and audit ledger.",
    category: "Inventory & Stock",
    defaultEnabled: true,
    tier: "STARTER",
    dependencies: ["product_catalog"],
    permissions: ["inventory.view", "inventory.adjust"],
  },
  stock_alerts: {
    key: "stock_alerts",
    name: "Low-Stock & Out-of-Stock Warnings",
    description: "Automated thresholds, reorder point alerts, and replenishment suggestions.",
    category: "Inventory & Stock",
    defaultEnabled: true,
    tier: "STARTER",
    dependencies: ["inventory_management"],
    permissions: ["inventory.view"],
  },
  stock_valuation: {
    key: "stock_valuation",
    name: "Stock Cost & Retail Valuation",
    description: "Financial stock valuation based on weighted average purchase costs and potential retail margin.",
    category: "Inventory & Stock",
    defaultEnabled: true,
    tier: "PROFESSIONAL",
    dependencies: ["inventory_management"],
    permissions: ["inventory.view"],
  },

  // --- 4. PROMOTIONS & LOYALTY ---
  customer_management: {
    key: "customer_management",
    name: "Customer Directory & CRM",
    description: "Customer database, mobile number lookup at checkout, credit balances, and purchase profiles.",
    category: "Promotions & Loyalty",
    defaultEnabled: true,
    tier: "STARTER",
    dependencies: [],
    permissions: ["customers.view", "customers.create"],
  },
  loyalty_rewards: {
    key: "loyalty_rewards",
    name: "Loyalty Points & Rewards Engine",
    description: "Points earning rules on billed amount, tier progression (Silver, Gold, Platinum), and point redemption at POS.",
    category: "Promotions & Loyalty",
    defaultEnabled: true,
    tier: "PROFESSIONAL",
    dependencies: ["customer_management", "pos_terminal"],
    permissions: ["rewards.view", "rewards.adjust"],
    isConfigurable: true,
    defaultConfig: { pointsPer100Rupees: 1, pointValueInRupees: 1 },
  },
  discounts_coupons: {
    key: "discounts_coupons",
    name: "Coupons & Promotional Discounts",
    description: "Configurable percentage & flat discount coupon codes, cart discounts, and minimum order rules.",
    category: "Promotions & Loyalty",
    defaultEnabled: true,
    tier: "STARTER",
    dependencies: ["pos_terminal"],
    permissions: ["discounts.view", "discounts.create"],
  },
  combo_pricing: {
    key: "combo_pricing",
    name: "Combo Package Bundles",
    description: "Packaged grocery and FMCG combos with automatic special bundle pricing during checkout.",
    category: "Promotions & Loyalty",
    defaultEnabled: true,
    tier: "PROFESSIONAL",
    dependencies: ["pos_terminal", "product_catalog"],
    permissions: ["combos.view", "combos.create"],
  },

  // --- 5. CUSTOMER PORTAL & ONLINE ---
  customer_portal: {
    key: "customer_portal",
    name: "Customer Self-Service Portal",
    description: "Customer accounts, authentication, online product catalog browsing, addresses, and order history.",
    category: "Customer Portal & Online",
    defaultEnabled: true,
    tier: "PROFESSIONAL",
    dependencies: ["product_catalog", "customer_management"],
    permissions: ["customers.view"],
  },
  online_ordering: {
    key: "online_ordering",
    name: "Online Ordering & Delivery Selection",
    description: "Persistent shopping cart, home delivery address selection, store pickup, and checkout flow.",
    category: "Customer Portal & Online",
    defaultEnabled: true,
    tier: "PROFESSIONAL",
    dependencies: ["customer_portal", "inventory_management"],
    permissions: ["orders.create"],
  },
  online_payment: {
    key: "online_payment",
    name: "Online Payment Gateways & Digital Wallets",
    description: "Accept digital payments online via UPI, NetBanking, Cards, and Customer Wallet.",
    category: "Customer Portal & Online",
    defaultEnabled: true,
    tier: "PROFESSIONAL",
    dependencies: ["online_ordering"],
    permissions: ["payments.create"],
  },
  customer_rewards: {
    key: "customer_rewards",
    name: "Loyalty Points Portal Redemption",
    description: "Allows customers to view accumulated points ledger and redeem them directly towards online orders.",
    category: "Customer Portal & Online",
    defaultEnabled: true,
    tier: "PROFESSIONAL",
    dependencies: ["customer_portal", "loyalty_rewards"],
    permissions: ["rewards.view"],
  },
  customer_cashback: {
    key: "customer_cashback",
    name: "Customer Wallet & Cashback System",
    description: "Earn cashback on eligible orders and utilize wallet balance seamlessly at online and POS checkouts.",
    category: "Customer Portal & Online",
    defaultEnabled: true,
    tier: "PROFESSIONAL",
    dependencies: ["customer_portal"],
    permissions: ["customers.view"],
  },
  customer_chatbot: {
    key: "customer_chatbot",
    name: "AI Customer Support Chatbot",
    description: "Automated real-time customer assistance for store timings, order tracking, and product queries.",
    category: "Customer Portal & Online",
    defaultEnabled: true,
    tier: "ENTERPRISE",
    dependencies: ["customer_portal"],
    permissions: ["customers.view"],
    isBeta: true,
  },
  order_tracking: {
    key: "order_tracking",
    name: "Real-Time Order Tracking & Dispatch Timeline",
    description: "Step-by-step milestone tracking from confirmed, packing, dispatch, to delivery arrival.",
    category: "Customer Portal & Online",
    defaultEnabled: true,
    tier: "STARTER",
    dependencies: ["online_ordering"],
    permissions: ["orders.view"],
  },

  // --- 6. PROCUREMENT & VENDORS ---
  suppliers_purchases: {
    key: "suppliers_purchases",
    name: "Suppliers & Purchase Inward Orders",
    description: "Vendor directory, purchase orders, goods received notes (GRN), and purchase price tracking.",
    category: "Procurement & Vendors",
    defaultEnabled: true,
    tier: "PROFESSIONAL",
    dependencies: ["product_catalog", "inventory_management"],
    permissions: ["suppliers.view", "purchases.view", "purchases.create"],
  },

  // --- 7. ANALYTICS & REPORTS ---
  reports_analytics: {
    key: "reports_analytics",
    name: "Store Reports & Sales Analytics",
    description: "Financial turnover dashboards, GST tax liability reports, payment mode splits, and category rankings.",
    category: "Analytics & Reports",
    defaultEnabled: true,
    tier: "STARTER",
    dependencies: ["pos_terminal"],
    permissions: ["reports.view"],
  },
  pdf_excel_exports: {
    key: "pdf_excel_exports",
    name: "PDF / Excel / CSV Export Engine",
    description: "Centralized binary export generation for Excel spreadsheets, CSV data, and print-friendly PDF ledgers.",
    category: "Analytics & Reports",
    defaultEnabled: true,
    tier: "STARTER",
    dependencies: ["reports_analytics"],
    permissions: ["reports.export"],
  },

  // --- 8. ADMINISTRATION & SYSTEM ---
  audit_logging: {
    key: "audit_logging",
    name: "Security & Operation Audit Trail",
    description: "Immutable tracking of cash drops, price changes, voids, refunds, stock adjustments, and logins.",
    category: "Administration & System",
    defaultEnabled: true,
    tier: "ENTERPRISE",
    dependencies: [],
    permissions: ["audit.view"],
  },
  store_settings: {
    key: "store_settings",
    name: "Store & Terminal Configuration",
    description: "Single store profile, receipt format, tax rules, and operational parameters.",
    category: "Administration & System",
    defaultEnabled: true,
    tier: "STARTER",
    dependencies: [],
    permissions: ["settings.view", "settings.edit"],
  },
};

export type FeatureKey = keyof typeof FEATURE_CATALOG;

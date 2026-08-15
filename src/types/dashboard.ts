import { OrderStatus, PaymentStatus } from "@/types/prisma-enums";

export type DateRangeFilter =
  | "today"
  | "yesterday"
  | "last_7_days"
  | "last_30_days"
  | "this_month"
  | "last_month"
  | "this_year"
  | "custom";

export interface SalesSummary {
  todaySales: number;
  salesGrowthPercentage: number;
  todayOrdersCount: number;
  ordersGrowthPercentage: number;
  averageOrderValue: number;
  grossProfit: number;
  grossProfitMargin: number;
}

export interface InventorySummary {
  totalProductsCount: number;
  lowStockCount: number;
  outOfStockCount: number;
  totalInventoryValue: number;
  reorderRequiredCount: number;
}

export interface CustomerSummary {
  totalCustomersCount: number;
  newCustomersThisMonth: number;
  returningCustomersCount: number;
  activeLoyaltyMembersCount: number;
}

export interface SalesTrendPoint {
  date: string;
  sales: number;
  orders: number;
}

export interface CategorySales {
  categoryName: string;
  salesAmount: number;
  percentage: number;
  fillColor: string;
}

export interface TopProduct {
  id: string;
  name: string;
  sku: string;
  categoryName: string;
  quantitySold: number;
  revenue: number;
  growth: number;
}

export interface LowStockProduct {
  id: string;
  name: string;
  sku: string;
  currentStock: number;
  minimumStock: number;
  unit: string;
  status: "CRITICAL" | "LOW_STOCK" | "OUT_OF_STOCK";
}

export interface RecentOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  totalAmount: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  createdAt: string;
}

export interface DashboardMetrics {
  salesSummary: SalesSummary;
  inventorySummary: InventorySummary;
  customerSummary: CustomerSummary;
  salesTrend: SalesTrendPoint[];
  categorySales: CategorySales[];
  topProducts: TopProduct[];
  lowStockProducts: LowStockProduct[];
  recentOrders: RecentOrder[];
  isDemoData: boolean;
}

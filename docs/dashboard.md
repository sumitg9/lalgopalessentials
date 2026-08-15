# Lalgopal Essentials — Application Shell & Dashboard Architecture Documentation (Phase 3)

This document provides a technical overview of the **Authenticated Application Shell & Retail Dashboard Architecture** powering the Lalgopal Essentials Departmental Store POS and Store Management application.

---

## 🏗️ 1. Application Shell & Route Group Layout

The shell uses Next.js Route Groups (`app/(dashboard)/layout.tsx`) to provide a single, unified layout wrapper without modifying URL paths:

```text
src/app/
├── (auth)/
│   ├── login/
│   ├── forgot-password/
│   └── reset-password/
│
└── (dashboard)/
    ├── layout.tsx
    ├── dashboard/
    ├── products/
    ├── inventory/
    ├── pos/
    ├── orders/
    ├── customers/
    ├── rewards/
    ├── coupons/
    ├── discounts/
    ├── offers/
    ├── combos/
    ├── suppliers/
    ├── purchases/
    ├── reports/
    ├── notifications/
    ├── users/
    ├── roles/
    └── settings/
```

---

## NAVIGATION SIDEBAR & RBAC FILTERING

The navigation sidebar ([`src/components/layout/AppSidebar.tsx`](file:///c:/Users/sumit/Downloads/Projects/lalgopalessentials/src/components/layout/AppSidebar.tsx)) organizes retail features into 9 collapsible sections:

1. **Main** (Dashboard)
2. **Sales & POS** (POS Terminal, Orders)
3. **Catalog** (Products, Categories, Brands, Units, Barcode Engine)
4. **Inventory** (Stock Levels, Stock Movements, Low Stock Alerts)
5. **Customers & CRM** (Customers, Loyalty Rewards)
6. **Promotions** (Discounts Engine, Coupons, Special Offers, Product Combos)
7. **Procurement** (Suppliers, Purchase Orders)
8. **Reports & Analytics** (Reports, Analytics)
9. **Administration** (Users, Roles & RBAC, Store Settings, Audit Logs)

### Double Filtering Engine
Every menu item is dynamically evaluated before rendering:
```typescript
const isVisible = isFeatureEnabled(item.featureKey) && hasPermission(user, item.requiredPermission);
```

---

## 🔝 3. Topbar Header Components

- **Store Switcher** ([`src/components/layout/StoreSwitcher.tsx`](file:///c:/Users/sumit/Downloads/Projects/lalgopalessentials/src/components/layout/StoreSwitcher.tsx)): Multi-store selector validating store authorization server-side.
- **Global Search Bar** ([`src/components/layout/AppHeader.tsx`](file:///c:/Users/sumit/Downloads/Projects/lalgopalessentials/src/components/layout/AppHeader.tsx)): Search input foundation integrated with `SearchService.searchGlobal()`.
- **Notification Center** ([`src/components/layout/NotificationCenter.tsx`](file:///c:/Users/sumit/Downloads/Projects/lalgopalessentials/src/components/layout/NotificationCenter.tsx)): Notification dropdown panel with unread badge counter, mark as read, and system alert feed.
- **User Profile & Logout**: Binds authenticated NextAuth user session, role badge, and triggers `signOut({ callbackUrl: "/login" })`.

---

## 📊 4. Dashboard Service Layer (`DashboardService`)

Dashboard metrics consume a typed service abstraction ([`src/services/dashboard.service.ts`](file:///c:/Users/sumit/Downloads/Projects/lalgopalessentials/src/services/dashboard.service.ts)):

```typescript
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
```

The service queries active database records where available and falls back to typed default values cleanly when database tables are unpopulated or offline.

---

## 🎨 5. Dashboard Widgets & Design System

- [`StatCard`](file:///c:/Users/sumit/Downloads/Projects/lalgopalessentials/src/modules/dashboard/components/StatCard.tsx): Reusable KPI card with value, growth percentage, trend icon, and skeleton loader.
- [`DashboardDateFilter`](file:///c:/Users/sumit/Downloads/Projects/lalgopalessentials/src/modules/dashboard/components/DashboardDateFilter.tsx): Global date range selector (Today, Yesterday, Last 7 Days, Last 30 Days, This Month, Last Month, Custom).
- [`SalesAnalyticsChart`](file:///c:/Users/sumit/Downloads/Projects/lalgopalessentials/src/modules/dashboard/components/SalesAnalyticsChart.tsx): Recharts Area/Line chart for sales and order volume trends.
- [`CategorySalesChart`](file:///c:/Users/sumit/Downloads/Projects/lalgopalessentials/src/modules/dashboard/components/CategorySalesChart.tsx): Recharts Donut chart for category sales distribution.
- [`TopProductsWidget`](file:///c:/Users/sumit/Downloads/Projects/lalgopalessentials/src/modules/dashboard/components/TopProductsWidget.tsx): Top selling SKUs table.
- [`LowStockWidget`](file:///c:/Users/sumit/Downloads/Projects/lalgopalessentials/src/modules/dashboard/components/LowStockWidget.tsx): Low stock warning table with centralized [`StatusBadge`](file:///c:/Users/sumit/Downloads/Projects/lalgopalessentials/src/components/ui/status-badge.tsx).
- [`RecentOrdersWidget`](file:///c:/Users/sumit/Downloads/Projects/lalgopalessentials/src/modules/dashboard/components/RecentOrdersWidget.tsx): Recent POS orders table.
- [`QuickActionsWidget`](file:///c:/Users/sumit/Downloads/Projects/lalgopalessentials/src/modules/dashboard/components/QuickActionsWidget.tsx): Operational action shortcuts gated by feature flags and permissions.

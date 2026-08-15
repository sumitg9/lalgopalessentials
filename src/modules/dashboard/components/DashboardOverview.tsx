"use client";

import * as React from "react";
import {
  ShoppingBag,
  Package,
  Users,
  AlertTriangle,
  Receipt,
  DollarSign,
  TrendingUp,
  Boxes,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatCard } from "./StatCard";
import { DashboardDateFilter } from "./DashboardDateFilter";
import { SalesAnalyticsChart } from "./SalesAnalyticsChart";
import { CategorySalesChart } from "./CategorySalesChart";
import { TopProductsWidget } from "./TopProductsWidget";
import { LowStockWidget } from "./LowStockWidget";
import { RecentOrdersWidget } from "./RecentOrdersWidget";
import { QuickActionsWidget } from "./QuickActionsWidget";
import { DashboardService } from "@/services/dashboard.service";
import { DashboardMetrics, DateRangeFilter } from "@/types/dashboard";
import { formatCurrency } from "@/lib/utils";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { features } from "@/config/features.config";

export function DashboardOverview() {
  const [dateFilter, setDateFilter] = React.useState<DateRangeFilter>("today");
  const [metrics, setMetrics] = React.useState<DashboardMetrics | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    setIsLoading(true);
    DashboardService.getDashboardMetrics(undefined, dateFilter).then((data) => {
      setMetrics(data);
      setIsLoading(false);
    });
  }, [dateFilter]);

  const sales = metrics?.salesSummary;
  const inventory = metrics?.inventorySummary;
  const customers = metrics?.customerSummary;

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-10">
      {/* Page Header with Global Date Range Filter */}
      <PageHeader
        title="Store Overview & Analytics Dashboard"
        description="Real-time sales, inventory alerts, customer metrics, and retail store operational overview"
      >
        <DashboardDateFilter value={dateFilter} onChange={setDateFilter} />
      </PageHeader>

      {/* Quick Actions Grid */}
      <QuickActionsWidget />

      {/* Primary KPI Metrics Grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Today's Sales"
          value={sales ? formatCurrency(sales.todaySales) : "₹0.00"}
          subtitle="Net retail revenue"
          growthPercentage={sales?.salesGrowthPercentage}
          icon={ShoppingBag}
          iconColorClass="text-emerald-600 bg-emerald-500/15 border-emerald-500/20"
          isLoading={isLoading}
        />
        <StatCard
          title="Today's Orders"
          value={sales ? `${sales.todayOrdersCount} Orders` : "0"}
          subtitle="Completed POS receipts"
          growthPercentage={sales?.ordersGrowthPercentage}
          icon={Receipt}
          iconColorClass="text-blue-600 bg-blue-500/15 border-blue-500/20"
          isLoading={isLoading}
        />
        <StatCard
          title="Average Order Value"
          value={sales ? formatCurrency(sales.averageOrderValue) : "₹0.00"}
          subtitle="Revenue per cart"
          icon={TrendingUp}
          iconColorClass="text-purple-600 bg-purple-500/15 border-purple-500/20"
          isLoading={isLoading}
        />
        <StatCard
          title="Gross Profit"
          value={sales ? formatCurrency(sales.grossProfit) : "₹0.00"}
          subtitle={`${sales?.grossProfitMargin || 0}% margin`}
          icon={DollarSign}
          iconColorClass="text-amber-600 bg-amber-500/15 border-amber-500/20"
          isLoading={isLoading}
        />
      </div>

      {/* Secondary KPI Metrics Grid (Inventory & Customers) */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Catalog SKUs"
          value={inventory ? `${inventory.totalProductsCount} SKUs` : "0"}
          subtitle="Active store inventory"
          icon={Package}
          iconColorClass="text-slate-600 bg-slate-500/15 border-slate-500/20"
          isLoading={isLoading}
        />
        <StatCard
          title="Low Stock Alerts"
          value={inventory ? `${inventory.lowStockCount} Items` : "0"}
          subtitle="Reorder required"
          icon={AlertTriangle}
          iconColorClass="text-amber-600 bg-amber-500/15 border-amber-500/20"
          isLoading={isLoading}
        />
        <StatCard
          title="Total Inventory Value"
          value={inventory ? formatCurrency(inventory.totalInventoryValue) : "₹0.00"}
          subtitle="Stock valuation"
          icon={Boxes}
          iconColorClass="text-teal-600 bg-teal-500/15 border-teal-500/20"
          isLoading={isLoading}
        />
        <StatCard
          title="Registered Customers"
          value={customers ? `${customers.totalCustomersCount}` : "0"}
          subtitle={`+${customers?.newCustomersThisMonth || 0} this month`}
          icon={Users}
          iconColorClass="text-indigo-600 bg-indigo-500/15 border-indigo-500/20"
          isLoading={isLoading}
        />
      </div>

      {/* Recharts Analytics Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <SalesAnalyticsChart data={metrics?.salesTrend || []} isLoading={isLoading} />
        <CategorySalesChart data={metrics?.categorySales || []} isLoading={isLoading} />
      </div>

      {/* Operational Widgets Grid (Top Products & Low Stock Alerts) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TopProductsWidget products={metrics?.topProducts || []} isLoading={isLoading} />
        <LowStockWidget products={metrics?.lowStockProducts || []} isLoading={isLoading} />
      </div>

      {/* Recent Orders Widget */}
      <div className="grid grid-cols-1 gap-6">
        <RecentOrdersWidget orders={metrics?.recentOrders || []} isLoading={isLoading} />
      </div>

      {/* Feature Flag & Architecture Matrix */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base font-bold">Subsystem Feature Configuration</CardTitle>
              <CardDescription className="text-xs mt-0.5">
                Enabled feature modules configured in <code className="font-mono bg-muted px-1 py-0.5 rounded text-[11px]">src/config/features.config.ts</code>
              </CardDescription>
            </div>
            <Badge variant="success" className="font-semibold text-xs">
              {Object.values(features).filter(Boolean).length} / {Object.keys(features).length} Modules Active
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-8 gap-2">
            {Object.entries(features).map(([key, enabled]) => (
              <div
                key={key}
                className="flex items-center justify-between p-2 rounded-lg border bg-muted/20 text-xs"
              >
                <span className="truncate capitalize font-medium text-foreground">{key}</span>
                {enabled ? (
                  <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
                ) : (
                  <span className="h-2 w-2 rounded-full bg-slate-400 shrink-0" />
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

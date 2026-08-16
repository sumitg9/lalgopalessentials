"use client";

import * as React from "react";
import {
  TrendingUp,
  Receipt,
  IndianRupee,
  ShoppingBag,
  Percent,
  Layers,
  CreditCard,
  Building2,
  RefreshCw,
  FileSpreadsheet,
  Download,
  AlertTriangle,
  ArrowUpRight,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import {
  SalesReportSummary,
  PaymentBreakdown,
  CategorySalesData,
  TaxReportSummary,
  InventoryValuationSummary,
} from "../services/report.service";
import { ReportExportModal } from "./ReportExportModal";

interface ReportsDashboardProps {
  sales: SalesReportSummary;
  payments: PaymentBreakdown[];
  categories: CategorySalesData[];
  tax: TaxReportSummary;
  inventory: InventoryValuationSummary;
  onRefresh?: () => void;
  isLoading?: boolean;
}

export function ReportsDashboard({
  sales,
  payments,
  categories,
  tax,
  inventory,
  onRefresh,
  isLoading = false,
}: ReportsDashboardProps) {
  const [exportModalOpen, setExportModalOpen] = React.useState(false);

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 px-3 py-1 font-semibold text-xs">
            Live Store Analytics
          </Badge>
          <span className="text-xs text-muted-foreground">Siliguri Single Store Operations</span>
        </div>

        <div className="flex items-center gap-2">
          {onRefresh && (
            <Button
              variant="outline"
              size="sm"
              onClick={onRefresh}
              disabled={isLoading}
              className="h-9 gap-1.5 text-xs font-semibold"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
              Refresh Metrics
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={() => setExportModalOpen(true)}
            className="h-9 gap-1.5 text-xs font-semibold text-emerald-600 border-emerald-600/30 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Export Data
          </Button>

          <Button
            variant="default"
            size="sm"
            onClick={() => setExportModalOpen(true)}
            className="h-9 gap-1.5 text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" />
            Export & Print Ledger
          </Button>
        </div>
      </div>

      <ReportExportModal
        open={exportModalOpen}
        onOpenChange={setExportModalOpen}
      />

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Net Revenue */}
        <Card className="border-l-4 border-l-emerald-500">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold">
              <span>Net Revenue</span>
              <div className="h-8 w-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                <IndianRupee className="h-4 w-4" />
              </div>
            </div>
            <div className="text-2xl font-black tracking-tight text-foreground font-mono">
              {formatCurrency(sales.totalRevenue)}
            </div>
            <div className="text-[11px] text-muted-foreground flex items-center gap-1">
              <span className="font-semibold text-emerald-600">Avg {formatCurrency(sales.averageOrderValue)}</span> / bill
            </div>
          </CardContent>
        </Card>

        {/* Total Completed Orders */}
        <Card className="border-l-4 border-l-blue-500">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold">
              <span>Completed Orders</span>
              <div className="h-8 w-8 rounded-lg bg-blue-500/10 text-blue-600 flex items-center justify-center">
                <Receipt className="h-4 w-4" />
              </div>
            </div>
            <div className="text-2xl font-black tracking-tight text-foreground font-mono">
              {sales.totalOrders}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {sales.totalItemsSold} total unit items billed
            </div>
          </CardContent>
        </Card>

        {/* Total Discount Given */}
        <Card className="border-l-4 border-l-amber-500">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold">
              <span>Discounts Granted</span>
              <div className="h-8 w-8 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center">
                <Percent className="h-4 w-4" />
              </div>
            </div>
            <div className="text-2xl font-black tracking-tight text-foreground font-mono">
              {formatCurrency(sales.totalDiscount)}
            </div>
            <div className="text-[11px] text-muted-foreground">
              Gross sales: {formatCurrency(sales.grossSales)}
            </div>
          </CardContent>
        </Card>

        {/* Gross Profit & FIFO COGS */}
        <Card className="border-l-4 border-l-emerald-600 bg-emerald-50/30 dark:bg-emerald-950/10">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold">
              <span className="text-emerald-800 dark:text-emerald-300 font-bold">FIFO Gross Profit</span>
              <div className="h-8 w-8 rounded-lg bg-emerald-500/20 text-emerald-700 flex items-center justify-center">
                <TrendingUp className="h-4 w-4" />
              </div>
            </div>
            <div className="text-2xl font-black tracking-tight text-emerald-700 dark:text-emerald-400 font-mono">
              {formatCurrency(sales.grossProfit || 0)}
            </div>
            <div className="text-[11px] text-muted-foreground flex items-center justify-between">
              <span>FIFO COGS: {formatCurrency(sales.totalCOGS || 0)}</span>
              <span className="font-bold text-emerald-700 font-mono">{sales.grossMarginPercent || 0}% margin</span>
            </div>
          </CardContent>
        </Card>

        {/* Stock Inventory Valuation */}
        <Card className="border-l-4 border-l-purple-500">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold">
              <span>FIFO Stock Valuation</span>
              <div className="h-8 w-8 rounded-lg bg-purple-500/10 text-purple-600 flex items-center justify-center">
                <Layers className="h-4 w-4" />
              </div>
            </div>
            <div className="text-2xl font-black tracking-tight text-foreground font-mono">
              {formatCurrency(inventory.totalCostValue)}
            </div>
            <div className="text-[11px] text-muted-foreground flex items-center justify-between">
              <span>Retail: {formatCurrency(inventory.totalRetailValue)}</span>
              <span className="text-purple-600 font-semibold">{inventory.totalQuantity} units</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Two Column Grid: Tax Liability & Payment Mode */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* GST Tax Liability Ledger */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Building2 className="h-4 w-4 text-emerald-600" />
              <span>GST Tax Ledger & Compliance</span>
            </CardTitle>
            <CardDescription className="text-xs">
              CGST & SGST collection split and non-taxable retail sales
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              <div className="p-3 bg-muted/40 rounded-xl border">
                <div className="text-[10px] text-muted-foreground uppercase font-semibold">Taxable Amount</div>
                <div className="text-sm font-bold font-mono text-foreground mt-1">
                  {formatCurrency(tax.taxableAmount)}
                </div>
              </div>
              <div className="p-3 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
                <div className="text-[10px] text-emerald-700 dark:text-emerald-400 uppercase font-semibold">Total GST</div>
                <div className="text-sm font-bold font-mono text-emerald-700 dark:text-emerald-300 mt-1">
                  {formatCurrency(tax.totalGst)}
                </div>
              </div>
              <div className="p-3 bg-muted/40 rounded-xl border">
                <div className="text-[10px] text-muted-foreground uppercase font-semibold">CGST (50%)</div>
                <div className="text-sm font-bold font-mono text-foreground mt-1">
                  {formatCurrency(tax.cgst)}
                </div>
              </div>
              <div className="p-3 bg-muted/40 rounded-xl border">
                <div className="text-[10px] text-muted-foreground uppercase font-semibold">SGST (50%)</div>
                <div className="text-sm font-bold font-mono text-foreground mt-1">
                  {formatCurrency(tax.sgst)}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs p-3 bg-muted/20 rounded-xl border">
              <span className="text-muted-foreground">Non-GST / Exempt Retail Sales</span>
              <span className="font-bold font-mono">{formatCurrency(tax.nonGstSales)}</span>
            </div>
          </CardContent>
        </Card>

        {/* Payment Methods Breakdown */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-blue-600" />
              <span>Payment Methods Breakdown</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Distribution across Cash, UPI QR, and Card payments
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {payments.length === 0 ? (
              <div className="text-center py-6 text-xs text-muted-foreground">No payments recorded yet</div>
            ) : (
              payments.map((p) => (
                <div key={p.method} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold">{p.method}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground text-[11px]">({p.transactionCount} txns)</span>
                      <span className="font-bold font-mono">{formatCurrency(p.totalAmount)}</span>
                      <Badge variant="outline" className="text-[10px] font-mono">
                        {p.percentage}%
                      </Badge>
                    </div>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(100, Math.max(5, p.percentage))}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Category Performance Breakdown */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-bold flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-amber-600" />
            <span>Category Performance & Revenue Contribution</span>
          </CardTitle>
          <CardDescription className="text-xs">
            Revenue and unit volumes grouped by grocery & FMCG categories
          </CardDescription>
        </CardHeader>
        <CardContent>
          {categories.length === 0 ? (
            <div className="text-center py-8 text-xs text-muted-foreground">No category sales recorded yet</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="text-[11px] text-muted-foreground uppercase bg-muted/40 border-y">
                  <tr>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3 text-right">Items Sold</th>
                    <th className="py-2.5 px-3 text-right">Total Revenue</th>
                    <th className="py-2.5 px-3 text-right">Contribution</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {categories.map((c) => {
                    const contribution =
                      sales.totalRevenue > 0
                        ? Math.round((c.revenue / sales.totalRevenue) * 1000) / 10
                        : 0;
                    return (
                      <tr key={c.categoryId} className="hover:bg-muted/20">
                        <td className="py-2.5 px-3 font-semibold text-foreground flex items-center gap-2">
                          <span className="h-2 w-2 rounded-full bg-emerald-500" />
                          {c.categoryName}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-muted-foreground">
                          {c.itemsSold} units
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-foreground">
                          {formatCurrency(c.revenue)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs">
                          <Badge variant="outline" className="text-[10px]">
                            {contribution}%
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

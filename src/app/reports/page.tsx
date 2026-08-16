"use client";

import * as React from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { ReportsDashboard } from "@/modules/reports/components/ReportsDashboard";
import {
  getSalesReportAction,
  getPaymentModeReportAction,
  getCategoryReportAction,
  getTaxReportAction,
  getInventoryValuationReportAction,
} from "@/modules/reports/actions/report.actions";
import {
  SalesReportSummary,
  PaymentBreakdown,
  CategorySalesData,
  TaxReportSummary,
  InventoryValuationSummary,
} from "@/modules/reports/services/report.service";
import { CardSkeleton } from "@/components/ui/skeleton";

export default function ReportsPage() {
  const storeId = "store_delhi_01";

  const [sales, setSales] = React.useState<SalesReportSummary>({
    totalRevenue: 0,
    totalOrders: 0,
    averageOrderValue: 0,
    totalDiscount: 0,
    totalTax: 0,
    totalItemsSold: 0,
    grossSales: 0,
  });

  const [payments, setPayments] = React.useState<PaymentBreakdown[]>([]);
  const [categories, setCategories] = React.useState<CategorySalesData[]>([]);
  const [tax, setTax] = React.useState<TaxReportSummary>({
    taxableAmount: 0,
    totalGst: 0,
    cgst: 0,
    sgst: 0,
    nonGstSales: 0,
  });
  const [inventory, setInventory] = React.useState<InventoryValuationSummary>({
    totalSkus: 0,
    totalQuantity: 0,
    totalCostValue: 0,
    totalRetailValue: 0,
    potentialProfit: 0,
    lowStockCount: 0,
  });

  const [isLoading, setIsLoading] = React.useState(true);

  const loadAllReports = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const [salesData, paymentsData, categoryData, taxData, invData] = await Promise.all([
        getSalesReportAction(storeId),
        getPaymentModeReportAction(storeId),
        getCategoryReportAction(storeId),
        getTaxReportAction(storeId),
        getInventoryValuationReportAction(storeId),
      ]);

      setSales(salesData);
      setPayments(paymentsData);
      setCategories(categoryData);
      setTax(taxData);
      setInventory(invData);
    } catch (_err) {
      // Error handled
    } finally {
      setIsLoading(false);
    }
  }, [storeId]);

  React.useEffect(() => {
    loadAllReports();
  }, [loadAllReports]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <PageHeader
        title="Reports & Sales Analytics"
        description="Comprehensive store turnover, GST tax liability, payment splits, and stock inventory ledger."
      />

      {isLoading ? (
        <div className="space-y-4">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : (
        <ReportsDashboard
          sales={sales}
          payments={payments}
          categories={categories}
          tax={tax}
          inventory={inventory}
          onRefresh={loadAllReports}
          isLoading={isLoading}
        />
      )}
    </div>
  );
}

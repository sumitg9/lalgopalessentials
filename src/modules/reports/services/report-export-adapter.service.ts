import { prisma } from "@/lib/prisma";
import { resolveStoreId } from "@/lib/store-resolver";
import { ReportService } from "./report.service";
import { formatCurrency } from "@/lib/utils";
import {
  ReportExportData,
  StoreMetadata,
  ReportSummaryMetric,
  ReportSection,
} from "@/services/export/export-engine.service";

export class ReportExportAdapterService {
  /**
   * Helper to fetch store details for headers.
   */
  private static async getStoreMetadata(storeId: string): Promise<StoreMetadata> {
    const actualStoreId = await resolveStoreId(storeId);
    const store = await prisma.store.findUnique({
      where: { id: actualStoreId },
    });

    return {
      name: store?.name || "Lalgopal Essentials",
      address: store?.address || "South Deshbandhu Para, Siliguri",
      phone: store?.phone || "9832017554",
      gstNumber: store?.gstNumber || "19AAACL1234F1Z5",
    };
  }

  /**
   * 1. Comprehensive Executive Sales & Tax Summary Report Export.
   */
  static async getSalesSummaryExportData(
    storeId: string,
    startDate?: Date,
    endDate?: Date,
    generatedByName?: string
  ): Promise<ReportExportData> {
    const store = await this.getStoreMetadata(storeId);

    // Call existing Phase 14 services - ZERO duplication
    const [sales, tax, payments, categories] = await Promise.all([
      ReportService.getSalesReport(storeId, startDate, endDate),
      ReportService.getTaxReport(storeId),
      ReportService.getPaymentModeReport(storeId),
      ReportService.getCategoryReport(storeId),
    ]);

    const filtersApplied: Record<string, string> = {
      "Date Range":
        startDate || endDate
          ? `${startDate ? startDate.toLocaleDateString("en-IN") : "Earliest"} to ${endDate ? endDate.toLocaleDateString("en-IN") : "Present"}`
          : "All Time",
      Store: store.name,
    };

    const summaryMetrics: ReportSummaryMetric[] = [
      { label: "Net Revenue", value: formatCurrency(sales.totalRevenue), subtext: `Avg ${formatCurrency(sales.averageOrderValue)}/order` },
      { label: "Billed Orders", value: sales.totalOrders, subtext: `${sales.totalItemsSold} total items sold` },
      { label: "Discounts Granted", value: formatCurrency(sales.totalDiscount), subtext: `Gross: ${formatCurrency(sales.grossSales)}` },
      { label: "GST Liability", value: formatCurrency(tax.totalGst), subtext: `CGST: ${formatCurrency(tax.cgst)} | SGST: ${formatCurrency(tax.sgst)}` },
    ];

    const sections: ReportSection[] = [
      // Section A: Payment Modes Breakdown
      {
        title: "Payment Mode Settlement Summary",
        description: "Reconciliation of payment collections across Cash, UPI QR, and Card instruments.",
        columns: [
          { header: "Payment Method", key: "method", width: 22 },
          { header: "Transactions Count", key: "transactionCount", width: 18, isInteger: true },
          { header: "Collected Amount (₹)", key: "totalAmount", width: 22, isCurrency: true },
          { header: "Share (%)", key: "percentage", width: 15, isPercentage: true },
        ],
        rows: payments.map((p) => ({
          method: p.method,
          transactionCount: p.transactionCount,
          totalAmount: formatCurrency(p.totalAmount),
          percentage: `${p.percentage}%`,
        })),
        totalsRow: {
          method: "TOTAL SETTLED",
          transactionCount: payments.reduce((sum, p) => sum + p.transactionCount, 0),
          totalAmount: formatCurrency(payments.reduce((sum, p) => sum + p.totalAmount, 0)),
          percentage: "100.0%",
        },
      },

      // Section B: Category Sales Breakdown
      {
        title: "Category-Wise Revenue Contribution",
        description: "Departmental sales performance and unit volume breakdown.",
        columns: [
          { header: "Category Name", key: "categoryName", width: 30 },
          { header: "Units Sold", key: "itemsSold", width: 16, isInteger: true },
          { header: "Net Revenue (₹)", key: "revenue", width: 22, isCurrency: true },
          { header: "Revenue Contribution (%)", key: "contribution", width: 25, isPercentage: true },
        ],
        rows: categories.map((c) => {
          const contrib = sales.totalRevenue > 0 ? Math.round((c.revenue / sales.totalRevenue) * 1000) / 10 : 0;
          return {
            categoryName: c.categoryName,
            itemsSold: c.itemsSold,
            revenue: formatCurrency(c.revenue),
            contribution: `${contrib}%`,
          };
        }),
        totalsRow: {
          categoryName: "TOTAL CATEGORY REVENUE",
          itemsSold: categories.reduce((sum, c) => sum + c.itemsSold, 0),
          revenue: formatCurrency(categories.reduce((sum, c) => sum + c.revenue, 0)),
          contribution: "100.0%",
        },
      },

      // Section C: GST Tax Liability
      {
        title: "GST Tax Liability & Compliance Ledger",
        description: "Breakup of taxable retail sales, central and state goods & service taxes.",
        columns: [
          { header: "Tax Category", key: "taxCategory", width: 35 },
          { header: "Amount (₹)", key: "amount", width: 25, isCurrency: true },
        ],
        rows: [
          { taxCategory: "Taxable Retail Base Amount", amount: formatCurrency(tax.taxableAmount) },
          { taxCategory: "CGST (Central GST - 50%)", amount: formatCurrency(tax.cgst) },
          { taxCategory: "SGST (State GST - 50%)", amount: formatCurrency(tax.sgst) },
          { taxCategory: "Non-GST / Exempt Retail Sales", amount: formatCurrency(tax.nonGstSales) },
        ],
        totalsRow: {
          taxCategory: "TOTAL GST COLLECTED",
          amount: formatCurrency(tax.totalGst),
        },
      },
    ];

    return {
      title: "Store Sales Turnover & Tax Report",
      subtitle: "Comprehensive Financial Performance, Payment Splits, and Tax Summary",
      store,
      generatedAt: new Date(),
      generatedByName,
      filtersApplied,
      summaryMetrics,
      sections,
    };
  }

  /**
   * 2. Stock Inventory Valuation & Reorder Ledger Export.
   */
  static async getInventoryValuationExportData(
    storeId: string,
    generatedByName?: string
  ): Promise<ReportExportData> {
    const store = await this.getStoreMetadata(storeId);
    const actualStoreId = await resolveStoreId(storeId);

    // Call existing Phase 14 valuation service + inventory table
    const [invSummary, inventories] = await Promise.all([
      ReportService.getInventoryValuationReport(storeId),
      prisma.inventory.findMany({
        where: { storeId: actualStoreId },
        include: {
          product: {
            include: {
              category: true,
              unit: true,
            },
          },
        },
        orderBy: { product: { name: "asc" } },
      }),
    ]);

    const summaryMetrics: ReportSummaryMetric[] = [
      { label: "Total Active SKUs", value: invSummary.totalSkus, subtext: "Catalog products in stock" },
      { label: "Total Physical Units", value: invSummary.totalQuantity, subtext: "Aggregated on-hand stock" },
      { label: "Stock Value (Cost)", value: formatCurrency(invSummary.totalCostValue), subtext: "Based on purchase cost" },
      { label: "Stock Value (Retail)", value: formatCurrency(invSummary.totalRetailValue), subtext: `Potential Profit: ${formatCurrency(invSummary.potentialProfit)}` },
    ];

    const rows = inventories.map((inv, idx) => {
      const qty = Number(inv.quantity || 0);
      const cost = Number(inv.averageCost || inv.product?.purchasePrice || 0);
      const retail = Number(inv.product?.sellingPrice || 0);
      const mrp = Number(inv.product?.mrp || retail);
      const totalCost = qty * cost;
      const totalRetail = qty * retail;
      const minStock = Number(inv.product?.minimumStock || 5);
      const isLowStock = qty <= minStock;

      return {
        slNo: idx + 1,
        name: inv.product?.name || "Unknown Item",
        sku: inv.product?.sku || "—",
        category: inv.product?.category?.name || "General",
        unit: inv.product?.unit?.shortName || "PCS",
        stockQty: qty,
        unitCost: formatCurrency(cost),
        unitRetail: formatCurrency(retail),
        mrp: formatCurrency(mrp),
        totalCostVal: formatCurrency(totalCost),
        totalRetailVal: formatCurrency(totalRetail),
        stockStatus: isLowStock ? "LOW STOCK" : "IN STOCK",
      };
    });

    const sections: ReportSection[] = [
      {
        title: "Itemized Stock Valuation & Inventory Audit Ledger",
        description: "Live warehouse on-hand stock quantities, purchase cost valuation, and potential retail values.",
        columns: [
          { header: "#", key: "slNo", width: 6, align: "center" },
          { header: "Product Name", key: "name", width: 28 },
          { header: "SKU", key: "sku", width: 14 },
          { header: "Category", key: "category", width: 18 },
          { header: "Unit", key: "unit", width: 8, align: "center" },
          { header: "Stock Qty", key: "stockQty", width: 12, isInteger: true },
          { header: "Unit Cost (₹)", key: "unitCost", width: 14, isCurrency: true },
          { header: "Selling Price (₹)", key: "unitRetail", width: 15, isCurrency: true },
          { header: "MRP (₹)", key: "mrp", width: 12, isCurrency: true },
          { header: "Total Cost (₹)", key: "totalCostVal", width: 16, isCurrency: true },
          { header: "Total Retail (₹)", key: "totalRetailVal", width: 16, isCurrency: true },
          { header: "Alert Status", key: "stockStatus", width: 14, align: "center" },
        ],
        rows,
        totalsRow: {
          name: "TOTALS",
          stockQty: invSummary.totalQuantity,
          totalCostVal: formatCurrency(invSummary.totalCostValue),
          totalRetailVal: formatCurrency(invSummary.totalRetailValue),
        },
      },
    ];

    return {
      title: "Stock Valuation & Inventory Ledger",
      subtitle: "Live Inventory Balances, Unit Costs, and Valuation Metrics",
      store,
      generatedAt: new Date(),
      generatedByName,
      filtersApplied: { Store: store.name, Status: "Active Catalog Items" },
      summaryMetrics,
      sections,
    };
  }

  /**
   * 3. Detailed Sales / Orders Transaction Register Export.
   */
  static async getSalesTransactionsRegisterExportData(
    storeId: string,
    startDate?: Date,
    endDate?: Date,
    generatedByName?: string
  ): Promise<ReportExportData> {
    const store = await this.getStoreMetadata(storeId);
    const actualStoreId = await resolveStoreId(storeId);

    const orders = await prisma.order.findMany({
      where: {
        storeId: actualStoreId,
        status: "COMPLETED",
        ...(startDate || endDate
          ? {
              createdAt: {
                ...(startDate ? { gte: startDate } : {}),
                ...(endDate ? { lte: endDate } : {}),
              },
            }
          : {}),
      },
      include: {
        cashier: { select: { name: true } },
        customer: { select: { name: true, phone: true } },
        items: true,
        payments: true,
      },
      orderBy: { createdAt: "desc" },
    });

    let totalGross = 0;
    let totalDiscount = 0;
    let totalTax = 0;
    let totalNet = 0;

    const rows = orders.map((o) => {
      const gross = Number(o.subtotal || 0);
      const disc = Number(o.discount || 0) + Number(o.couponDiscount || 0);
      const tax = Number(o.tax || 0);
      const net = Number(o.total || 0);

      totalGross += gross;
      totalDiscount += disc;
      totalTax += tax;
      totalNet += net;

      const paymentMethods = Array.from(new Set(o.payments.map((p) => p.method))).join(", ") || "CASH";

      return {
        orderNumber: o.orderNumber,
        dateTime: new Date(o.createdAt).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" }),
        customer: o.customer?.name || "Walk-in Customer",
        cashier: o.cashier?.name || "Online",
        itemCount: o.items.length,
        paymentMethods,
        subtotal: formatCurrency(gross),
        discount: formatCurrency(disc),
        tax: formatCurrency(tax),
        total: formatCurrency(net),
      };
    });

    const summaryMetrics: ReportSummaryMetric[] = [
      { label: "Total Billed Orders", value: orders.length },
      { label: "Net Revenue Collected", value: formatCurrency(totalNet) },
      { label: "Total Discounts Given", value: formatCurrency(totalDiscount) },
      { label: "Total GST Collected", value: formatCurrency(totalTax) },
    ];

    const sections: ReportSection[] = [
      {
        title: "Completed Sales Transaction Register",
        description: "Chronological listing of settled POS customer orders and receipts.",
        columns: [
          { header: "Receipt #", key: "orderNumber", width: 16 },
          { header: "Date / Time", key: "dateTime", width: 18 },
          { header: "Customer", key: "customer", width: 22 },
          { header: "Cashier", key: "cashier", width: 18 },
          { header: "Items", key: "itemCount", width: 10, isInteger: true, align: "center" },
          { header: "Payment Mode", key: "paymentMethods", width: 16, align: "center" },
          { header: "Gross (₹)", key: "subtotal", width: 15, isCurrency: true },
          { header: "Discount (₹)", key: "discount", width: 14, isCurrency: true },
          { header: "GST (₹)", key: "tax", width: 14, isCurrency: true },
          { header: "Net Total (₹)", key: "total", width: 16, isCurrency: true },
        ],
        rows,
        totalsRow: {
          orderNumber: "TOTALS",
          itemCount: orders.reduce((sum, o) => sum + o.items.length, 0),
          subtotal: formatCurrency(totalGross),
          discount: formatCurrency(totalDiscount),
          tax: formatCurrency(totalTax),
          total: formatCurrency(totalNet),
        },
      },
    ];

    return {
      title: "Sales Transaction Register",
      subtitle: "Detailed List of Completed POS Customer Receipts",
      store,
      generatedAt: new Date(),
      generatedByName,
      filtersApplied: {
        Store: store.name,
        Period:
          startDate || endDate
            ? `${startDate ? startDate.toLocaleDateString("en-IN") : "Earliest"} to ${endDate ? endDate.toLocaleDateString("en-IN") : "Present"}`
            : "All Time",
      },
      summaryMetrics,
      sections,
    };
  }
}

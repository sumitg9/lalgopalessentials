import { prisma } from "@/lib/prisma";
import { resolveStoreId } from "@/lib/store-resolver";
import { Prisma } from "@prisma/client";
import { InventoryCostingService } from "@/modules/inventory/services/inventory-costing.service";

export interface SalesReportSummary {
  totalRevenue: number;
  totalOrders: number;
  averageOrderValue: number;
  totalDiscount: number;
  totalTax: number;
  totalItemsSold: number;
  grossSales: number;
  totalCOGS: number;
  grossProfit: number;
  grossMarginPercent: number;
}

export interface PaymentBreakdown {
  method: string;
  totalAmount: number;
  transactionCount: number;
  percentage: number;
}

export interface CategorySalesData {
  categoryId: string;
  categoryName: string;
  itemsSold: number;
  revenue: number;
  cogs: number;
  grossProfit: number;
  grossMarginPercent: number;
}

export interface ProductProfitReportItem {
  productId: string;
  productName: string;
  sku: string;
  categoryName: string;
  unitsSold: number;
  revenue: number;
  cogs: number;
  grossProfit: number;
  grossMarginPercent: number;
}

export interface TaxReportSummary {
  taxableAmount: number;
  totalGst: number;
  cgst: number;
  sgst: number;
  nonGstSales: number;
}

export interface InventoryValuationSummary {
  totalSkus: number;
  totalQuantity: number;
  totalCostValue: number;
  totalRetailValue: number;
  potentialProfit: number;
  activeBatchesCount: number;
  lowStockCount: number;
}

export class ReportService {
  /**
   * Generates comprehensive store sales & profit summary using stored FIFO COGS.
   */
  static async getSalesReport(
    storeId: string,
    startDate?: Date,
    endDate?: Date
  ): Promise<SalesReportSummary> {
    const actualStoreId = await resolveStoreId(storeId);

    const where: Prisma.OrderWhereInput = {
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
    };

    const orders = await prisma.order.findMany({
      where,
      include: {
        items: true,
      },
    });

    const totalOrders = orders.length;
    let totalRevenue = 0;
    let totalDiscount = 0;
    let totalTax = 0;
    let totalItemsSold = 0;
    let grossSales = 0;
    let totalCOGS = 0;

    for (const order of orders) {
      const orderTot = Number(order.total || 0);
      const disc = Number(order.discount || 0) + Number(order.couponDiscount || 0) + Number(order.rewardDiscount || 0) + Number(order.cashbackDiscount || 0);
      const tax = Number(order.tax || 0);
      const subtotal = Number(order.subtotal || 0);

      totalRevenue += orderTot;
      totalDiscount += disc;
      totalTax += tax;
      grossSales += subtotal;

      for (const item of order.items) {
        totalItemsSold += Number(item.quantity || 0);
        // Authoritative FIFO COGS stored on the OrderItem at the time of sale
        totalCOGS += Number(item.cogs || 0);
      }
    }

    const averageOrderValue = totalOrders > 0 ? Math.round((totalRevenue / totalOrders) * 100) / 100 : 0;
    const grossProfit = Math.round((totalRevenue - totalCOGS) * 100) / 100;
    const grossMarginPercent = totalRevenue > 0 ? Math.round((grossProfit / totalRevenue) * 1000) / 10 : 0;

    return {
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      totalOrders,
      averageOrderValue,
      totalDiscount: Math.round(totalDiscount * 100) / 100,
      totalTax: Math.round(totalTax * 100) / 100,
      totalItemsSold: Math.round(totalItemsSold * 100) / 100,
      grossSales: Math.round(grossSales * 100) / 100,
      totalCOGS: Math.round(totalCOGS * 100) / 100,
      grossProfit,
      grossMarginPercent,
    };
  }

  /**
   * Product-level Profit & Margin Report using stored FIFO COGS.
   */
  static async getProductProfitReport(
    storeId: string,
    startDate?: Date,
    endDate?: Date
  ): Promise<ProductProfitReportItem[]> {
    const actualStoreId = await resolveStoreId(storeId);

    const orderItems = await prisma.orderItem.findMany({
      where: {
        order: {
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
      },
      include: {
        product: {
          include: { category: true },
        },
      },
    });

    const productMap: Record<
      string,
      { productId: string; name: string; sku: string; category: string; units: number; revenue: number; cogs: number }
    > = {};

    for (const item of orderItems) {
      const pid = item.productId;
      if (!productMap[pid]) {
        productMap[pid] = {
          productId: pid,
          name: item.productNameSnapshot || item.product?.name || "Product",
          sku: item.skuSnapshot || item.product?.sku || "",
          category: item.product?.category?.name || "General",
          units: 0,
          revenue: 0,
          cogs: 0,
        };
      }

      productMap[pid].units += Number(item.quantity || 0);
      productMap[pid].revenue += Number(item.total || 0);
      productMap[pid].cogs += Number(item.cogs || 0);
    }

    return Object.values(productMap)
      .map((p) => {
        const grossProfit = Math.round((p.revenue - p.cogs) * 100) / 100;
        const grossMarginPercent = p.revenue > 0 ? Math.round((grossProfit / p.revenue) * 1000) / 10 : 0;
        return {
          productId: p.productId,
          productName: p.name,
          sku: p.sku,
          categoryName: p.category,
          unitsSold: Math.round(p.units * 1000) / 1000,
          revenue: Math.round(p.revenue * 100) / 100,
          cogs: Math.round(p.cogs * 100) / 100,
          grossProfit,
          grossMarginPercent,
        };
      })
      .sort((a, b) => b.grossProfit - a.grossProfit);
  }

  /**
   * Payment method breakdown (Cash, UPI, Card, Split).
   */
  static async getPaymentModeReport(storeId: string): Promise<PaymentBreakdown[]> {
    const actualStoreId = await resolveStoreId(storeId);

    const payments = await prisma.payment.findMany({
      where: {
        storeId: actualStoreId,
        status: "PAID",
      },
    });

    const grouped: Record<string, { totalAmount: number; count: number }> = {};
    let grandTotal = 0;

    for (const p of payments) {
      const method = p.method || "CASH";
      const amt = Number(p.amount || 0);
      if (!grouped[method]) {
        grouped[method] = { totalAmount: 0, count: 0 };
      }
      grouped[method].totalAmount += amt;
      grouped[method].count += 1;
      grandTotal += amt;
    }

    return Object.entries(grouped).map(([method, data]) => ({
      method,
      totalAmount: Math.round(data.totalAmount * 100) / 100,
      transactionCount: data.count,
      percentage: grandTotal > 0 ? Math.round((data.totalAmount / grandTotal) * 1000) / 10 : 0,
    }));
  }

  /**
   * Category-wise sales analytics with FIFO Profitability.
   */
  static async getCategoryReport(storeId: string): Promise<CategorySalesData[]> {
    const actualStoreId = await resolveStoreId(storeId);

    const orderItems = await prisma.orderItem.findMany({
      where: {
        order: {
          storeId: actualStoreId,
          status: "COMPLETED",
        },
      },
      include: {
        product: {
          include: {
            category: true,
          },
        },
      },
    });

    const categoryMap: Record<string, { name: string; itemsSold: number; revenue: number; cogs: number }> = {};

    for (const item of orderItems) {
      const catId = item.product?.categoryId || "cat_uncategorized";
      const catName = item.product?.category?.name || "General / Loose Items";

      if (!categoryMap[catId]) {
        categoryMap[catId] = { name: catName, itemsSold: 0, revenue: 0, cogs: 0 };
      }

      categoryMap[catId].itemsSold += Number(item.quantity || 0);
      categoryMap[catId].revenue += Number(item.total || 0);
      categoryMap[catId].cogs += Number(item.cogs || 0);
    }

    return Object.entries(categoryMap)
      .map(([categoryId, data]) => {
        const grossProfit = Math.round((data.revenue - data.cogs) * 100) / 100;
        const grossMarginPercent = data.revenue > 0 ? Math.round((grossProfit / data.revenue) * 1000) / 10 : 0;
        return {
          categoryId,
          categoryName: data.name,
          itemsSold: Math.round(data.itemsSold * 100) / 100,
          revenue: Math.round(data.revenue * 100) / 100,
          cogs: Math.round(data.cogs * 100) / 100,
          grossProfit,
          grossMarginPercent,
        };
      })
      .sort((a, b) => b.revenue - a.revenue);
  }

  /**
   * GST Tax Summary and Tax Liability Report.
   */
  static async getTaxReport(storeId: string): Promise<TaxReportSummary> {
    const actualStoreId = await resolveStoreId(storeId);

    const orders = await prisma.order.findMany({
      where: {
        storeId: actualStoreId,
        status: "COMPLETED",
      },
    });

    let taxableAmount = 0;
    let totalGst = 0;
    let nonGstSales = 0;

    for (const order of orders) {
      const tax = Number(order.tax || 0);
      const subtotal = Number(order.subtotal || 0);

      if (tax > 0) {
        taxableAmount += subtotal;
        totalGst += tax;
      } else {
        nonGstSales += subtotal;
      }
    }

    const halfGst = Math.round((totalGst / 2) * 100) / 100;

    return {
      taxableAmount: Math.round(taxableAmount * 100) / 100,
      totalGst: Math.round(totalGst * 100) / 100,
      cgst: halfGst,
      sgst: halfGst,
      nonGstSales: Math.round(nonGstSales * 100) / 100,
    };
  }

  /**
   * Stock Valuation & Inventory Ledger based strictly on active FIFO batches:
   * Total Valuation = sum(batch.quantityRemaining * batch.unitCost).
   */
  static async getInventoryValuationReport(storeId: string): Promise<InventoryValuationSummary> {
    const actualStoreId = await resolveStoreId(storeId);
    const valuation = await InventoryCostingService.calculateInventoryValuation(actualStoreId);

    const inventories = await prisma.inventory.findMany({
      where: { storeId: actualStoreId },
      include: { product: true },
    });

    let lowStockCount = 0;
    for (const inv of inventories) {
      const qty = Number(inv.quantity || 0);
      const minStock = Number(inv.product?.minimumStock || 5);
      if (qty <= minStock) {
        lowStockCount++;
      }
    }

    return {
      totalSkus: inventories.length,
      totalQuantity: valuation.totalRemainingUnits,
      totalCostValue: valuation.totalCostValuation,
      totalRetailValue: valuation.totalRetailValuation,
      potentialProfit: valuation.potentialProfit,
      activeBatchesCount: valuation.activeBatchesCount,
      lowStockCount,
    };
  }
}

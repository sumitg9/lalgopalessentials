import { prisma } from "@/lib/prisma";
import { resolveStoreId } from "@/lib/store-resolver";
import { Prisma } from "@prisma/client";

export interface SalesReportSummary {
  totalRevenue: number;
  totalOrders: number;
  averageOrderValue: number;
  totalDiscount: number;
  totalTax: number;
  totalItemsSold: number;
  grossSales: number;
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
  lowStockCount: number;
}

export class ReportService {
  /**
   * Generates comprehensive store sales summary.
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

    for (const order of orders) {
      totalRevenue += Number(order.total || 0);
      totalDiscount += Number(order.discount || 0) + Number(order.couponDiscount || 0);
      totalTax += Number(order.tax || 0);
      grossSales += Number(order.subtotal || 0);

      for (const item of order.items) {
        totalItemsSold += Number(item.quantity || 0);
      }
    }

    const averageOrderValue = totalOrders > 0 ? Math.round((totalRevenue / totalOrders) * 100) / 100 : 0;

    return {
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      totalOrders,
      averageOrderValue,
      totalDiscount: Math.round(totalDiscount * 100) / 100,
      totalTax: Math.round(totalTax * 100) / 100,
      totalItemsSold: Math.round(totalItemsSold * 100) / 100,
      grossSales: Math.round(grossSales * 100) / 100,
    };
  }

  /**
   * Payment method breakdown (Cash, UPI, Card, Split).
   */
  static async getPaymentModeReport(storeId: string): Promise<PaymentBreakdown[]> {
    const actualStoreId = await resolveStoreId(storeId);

    const payments = await prisma.payment.findMany({
      where: {
        storeId: actualStoreId,
        status: "COMPLETED",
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
   * Category-wise sales analytics.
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

    const categoryMap: Record<string, { name: string; itemsSold: number; revenue: number }> = {};

    for (const item of orderItems) {
      const catId = item.product?.categoryId || "cat_uncategorized";
      const catName = item.product?.category?.name || "General / Loose Items";

      if (!categoryMap[catId]) {
        categoryMap[catId] = { name: catName, itemsSold: 0, revenue: 0 };
      }

      categoryMap[catId].itemsSold += Number(item.quantity || 0);
      categoryMap[catId].revenue += Number(item.total || 0);
    }

    return Object.entries(categoryMap)
      .map(([categoryId, data]) => ({
        categoryId,
        categoryName: data.name,
        itemsSold: Math.round(data.itemsSold * 100) / 100,
        revenue: Math.round(data.revenue * 100) / 100,
      }))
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
   * Stock Valuation & Inventory Ledger.
   */
  static async getInventoryValuationReport(storeId: string): Promise<InventoryValuationSummary> {
    const actualStoreId = await resolveStoreId(storeId);

    const inventories = await prisma.inventory.findMany({
      where: {
        storeId: actualStoreId,
      },
      include: {
        product: true,
      },
    });

    let totalQuantity = 0;
    let totalCostValue = 0;
    let totalRetailValue = 0;
    let lowStockCount = 0;

    for (const inv of inventories) {
      const qty = Number(inv.quantity || 0);
      const cost = Number(inv.averageCost || inv.product?.purchasePrice || 0);
      const retail = Number(inv.product?.sellingPrice || 0);
      const minStock = Number(inv.product?.minimumStock || 5);

      totalQuantity += qty;
      totalCostValue += qty * cost;
      totalRetailValue += qty * retail;

      if (qty <= minStock) {
        lowStockCount++;
      }
    }

    return {
      totalSkus: inventories.length,
      totalQuantity: Math.round(totalQuantity * 100) / 100,
      totalCostValue: Math.round(totalCostValue * 100) / 100,
      totalRetailValue: Math.round(totalRetailValue * 100) / 100,
      potentialProfit: Math.round((totalRetailValue - totalCostValue) * 100) / 100,
      lowStockCount,
    };
  }
}

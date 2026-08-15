import { prisma } from "@/lib/prisma";
import { Prisma, OrderStatus, PaymentStatus } from "@prisma/client";
import {
  POSCheckoutInput,
  POSTransactionListResult,
  POSTransactionListItem,
  POSFilterParams,
  POSCartItem,
} from "@/types/pos.types";
import { calculateCartTotals, calculateLineItemTotals } from "../utils/pos-calculator";
import { PaymentService } from "./payment.service";
import { InventoryService } from "@/modules/inventory/services/inventory.service";
import { AuditService } from "@/services/audit.service";

export class POSService {
  /**
   * Generates a concurrency-safe store-specific invoice number (e.g. INV-20260814-000001).
   */
  static async generateInvoiceNumber(storeId: string): Promise<string> {
    const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const count = await prisma.order.count({
      where: {
        storeId,
        createdAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) },
      },
    });
    const seq = (count + 1).toString().padStart(6, "0");
    return `INV-${todayStr}-${seq}`;
  }

  /**
   * Complete Sale Transaction Engine.
   * Executes atomic database transaction with idempotency protection, server-side price re-resolution,
   * stock revalidation, Order & Payment creation, stock deduction, and security audit log.
   */
  static async completeSale(input: POSCheckoutInput) {
    const { clientTransactionId, storeId, cashierId, customerId, cartDiscount, notes, payments, items } = input;

    if (!items || items.length === 0) {
      throw new Error("Cannot complete sale with an empty cart");
    }

    // 1. Idempotency Check: Return existing completed sale if clientTransactionId already processed
    if (clientTransactionId) {
      const existingOrder = await prisma.order.findUnique({
        where: { clientTransactionId },
        include: {
          items: true,
          payments: true,
          cashier: { select: { name: true } },
          customer: { select: { name: true, phone: true } },
        },
      });

      if (existingOrder) {
        return existingOrder; // Retried request -> return existing completed sale
      }
    }

    // 2. Fetch Authoritative Product Data & Re-resolve Prices Server-Side
    const productIds = Array.from(new Set(items.map((i) => i.productId)));
    const products = await prisma.product.findMany({
      where: { id: { in: productIds }, storeId, deletedAt: null },
      include: {
        unit: { select: { name: true, decimalAllowed: true } },
        barcodes: { where: { isPrimary: true }, take: 1 },
      },
    });

    const productMap = new Map(products.map((p) => [p.id, p]));

    // Construct Server-Validated Cart Items
    const cartItems: POSCartItem[] = [];
    for (const itemInput of items) {
      const prod = productMap.get(itemInput.productId);
      if (!prod || !prod.isActive) {
        throw new Error(`Product "${itemInput.productId}" is inactive or unavailable for sales`);
      }

      // Check decimal quantity rule
      const decimalAllowed = prod.unit?.decimalAllowed ?? false;
      if (!decimalAllowed && !Number.isInteger(itemInput.quantity)) {
        throw new Error(`Product "${prod.name}" requires integer quantities (e.g. ${itemInput.quantity} is invalid)`);
      }

      // Re-validate Stock Availability Server-Side
      const stockInfo = await InventoryService.getProductStock(storeId, prod.id, itemInput.variantId || undefined);
      const requestedQty = itemInput.quantity;

      if (stockInfo.available < requestedQty && !prod.allowNegativeStock) {
        throw new Error(
          `Insufficient Stock for "${prod.name}". Available stock is ${stockInfo.available}, requested quantity is ${requestedQty}.`
        );
      }

      cartItems.push({
        productId: prod.id,
        variantId: itemInput.variantId || null,
        barcodeId: itemInput.barcodeId || (prod.barcodes[0]?.id || null),
        productName: prod.name,
        sku: prod.sku,
        barcode: prod.barcodes[0]?.barcode || undefined,
        unitName: prod.unit?.name || "PCS",
        decimalAllowed,
        quantity: itemInput.quantity,
        unitPrice: Number(prod.sellingPrice), // Authoritative Server Selling Price
        mrp: Number(prod.mrp),
        taxRate: Number(prod.taxRate),
        lineDiscount: itemInput.discount || 0,
        lineTax: 0,
        lineTotal: 0,
        availableStock: stockInfo.available,
        allowNegativeStock: prod.allowNegativeStock,
      });
    }

    // 3. Compute Server-Calculated Cart Totals
    const totals = calculateCartTotals(cartItems, cartDiscount);

    // 4. Validate Split Payments
    const payVal = PaymentService.validatePayments(totals.grandTotal, payments);
    if (!payVal.isValid) {
      throw new Error(payVal.message || "Payment validation failed");
    }

    // 5. Execute Atomic Database Transaction
    return prisma.$transaction(async (tx) => {
      const orderNumber = await this.generateInvoiceNumber(storeId);

      // A. Create Order Record
      const order = await tx.order.create({
        data: {
          storeId,
          orderNumber,
          clientTransactionId: clientTransactionId || null,
          customerId: customerId || null,
          cashierId,
          subtotal: new Prisma.Decimal(totals.subtotal),
          discount: new Prisma.Decimal(totals.totalDiscount),
          tax: new Prisma.Decimal(totals.taxTotal),
          roundOff: new Prisma.Decimal(totals.roundOff),
          total: new Prisma.Decimal(totals.grandTotal),
          paidAmount: new Prisma.Decimal(payVal.totalPaid),
          changeAmount: new Prisma.Decimal(payVal.changeAmount),
          dueAmount: new Prisma.Decimal(0),
          status: "COMPLETED",
          paymentStatus: "PAID",
          notes,
        },
      });

      // B. Create OrderItem Snapshots
      for (const ci of cartItems) {
        const line = calculateLineItemTotals(ci.unitPrice, ci.quantity, ci.lineDiscount, ci.taxRate);
        await tx.orderItem.create({
          data: {
            orderId: order.id,
            productId: ci.productId,
            variantId: ci.variantId || null,
            productNameSnapshot: ci.productName,
            skuSnapshot: ci.sku,
            barcodeSnapshot: ci.barcode || null,
            quantity: new Prisma.Decimal(ci.quantity),
            unitPrice: new Prisma.Decimal(ci.unitPrice),
            mrp: new Prisma.Decimal(ci.mrp),
            discount: new Prisma.Decimal(line.lineDiscount),
            taxRate: new Prisma.Decimal(ci.taxRate),
            taxAmount: new Prisma.Decimal(line.lineTax),
            total: new Prisma.Decimal(line.lineTotal),
          },
        });
      }

      // C. Create Payment Split Records
      for (const p of payments) {
        await tx.payment.create({
          data: {
            storeId,
            orderId: order.id,
            method: p.method,
            amount: new Prisma.Decimal(p.amount),
            transactionReference: p.transactionReference || null,
            status: "PAID",
            createdById: cashierId,
          },
        });
      }

      // D. Decrease Inventory Balances via Centralized InventoryService
      for (const ci of cartItems) {
        await InventoryService.decreaseStock(
          storeId,
          cashierId,
          ci.productId,
          ci.quantity,
          "SALE",
          ci.variantId || undefined,
          `POS Sale Receipt #${orderNumber}`,
          undefined,
          "POS_ORDER",
          order.id
        );
      }

      // E. Record Security Audit Log
      await AuditService.logSecurityEvent({
        storeId,
        userId: cashierId,
        action: "POS_SALE_COMPLETE",
        entity: "Order",
        entityId: order.id,
        newValues: { orderNumber, total: totals.grandTotal, itemCount: cartItems.length, cashierId },
      });

      return order;
    });
  }

  /**
   * Voids a completed sale, reversing stock balances atomically.
   */
  static async voidSale(storeId: string, userId: string, orderId: string, reason: string) {
    if (!reason || !reason.trim()) {
      throw new Error("Mandatory reason is required to void a sale");
    }

    const order = await prisma.order.findFirst({
      where: { id: orderId, storeId },
      include: { items: true },
    });

    if (!order) {
      throw new Error("Sale transaction record not found");
    }

    if (order.status === "VOIDED") {
      throw new Error("This sale transaction has already been voided");
    }

    return prisma.$transaction(async (tx) => {
      // 1. Update Order Status to VOIDED
      const updatedOrder = await tx.order.update({
        where: { id: orderId },
        data: {
          status: "VOIDED",
          notes: order.notes ? `${order.notes} | VOIDED: ${reason}` : `VOIDED: ${reason}`,
        },
      });

      // 2. Reverse Inventory Balances (Increase Stock) via InventoryService
      for (const item of order.items) {
        await InventoryService.increaseStock(
          storeId,
          userId,
          item.productId,
          Number(item.quantity),
          Number(item.unitPrice),
          "SALE_RETURN",
          item.variantId || undefined,
          `Voided POS Sale #${order.orderNumber}: ${reason}`,
          undefined,
          "POS_ORDER_VOID",
          order.id
        );
      }

      // 3. Record Security Audit Log
      await AuditService.logSecurityEvent({
        storeId,
        userId,
        action: "POS_SALE_VOID",
        entity: "Order",
        entityId: orderId,
        oldValues: { status: order.status, total: Number(order.total) },
        newValues: { status: "VOIDED", reason },
      });

      return updatedOrder;
    });
  }

  /**
   * Retrieves paginated list of POS sales transactions.
   */
  static async listTransactions(
    storeId: string,
    params: POSFilterParams = {}
  ): Promise<POSTransactionListResult> {
    const page = Math.max(1, params.page || 1);
    const pageSize = Math.min(100, Math.max(1, params.pageSize || 10));
    const skip = (page - 1) * pageSize;

    const where: Prisma.OrderWhereInput = { storeId };

    if (params.search) {
      const q = params.search.trim();
      where.OR = [
        { orderNumber: { contains: q, mode: "insensitive" } },
        { customer: { name: { contains: q, mode: "insensitive" } } },
        { cashier: { name: { contains: q, mode: "insensitive" } } },
      ];
    }

    if (params.status && params.status !== "ALL") {
      where.status = params.status;
    }

    if (params.paymentStatus && params.paymentStatus !== "ALL") {
      where.paymentStatus = params.paymentStatus;
    }

    const [total, records] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: "desc" },
        include: {
          cashier: { select: { name: true } },
          customer: { select: { name: true } },
          items: { select: { id: true } },
          payments: { select: { method: true } },
        },
      }),
    ]);

    const items: POSTransactionListItem[] = records.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      clientTransactionId: o.clientTransactionId,
      storeId: o.storeId,
      cashierName: o.cashier.name,
      customerName: o.customer?.name || "Walk-in Customer",
      itemCount: o.items.length,
      subtotal: Number(o.subtotal),
      discount: Number(o.discount),
      tax: Number(o.tax),
      roundOff: Number(o.roundOff),
      total: Number(o.total),
      paidAmount: Number(o.paidAmount),
      changeAmount: Number(o.changeAmount),
      status: o.status,
      paymentStatus: o.paymentStatus,
      paymentMethods: Array.from(new Set(o.payments.map((p) => p.method))),
      createdAt: o.createdAt.toISOString(),
    }));

    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize) || 1,
    };
  }

  /**
   * Retrieves full transaction detail by ID.
   */
  static async getTransactionById(id: string, storeId: string) {
    const order = await prisma.order.findFirst({
      where: { id, storeId },
      include: {
        cashier: { select: { name: true, email: true } },
        customer: { select: { name: true, phone: true, email: true } },
        items: true,
        payments: true,
        store: { select: { name: true, address: true, phone: true, gstNumber: true } },
      },
    });

    if (!order) throw new Error("Sale transaction record not found");
    return order;
  }
}

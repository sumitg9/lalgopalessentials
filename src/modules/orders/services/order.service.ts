import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { OrderStatus, PaymentStatus } from "@/types/prisma-enums";
import {
  OrderFilterParams,
  OrderListResult,
  OrderListItem,
  OrderDetail,
} from "@/types/orders.types";
import { AuditService } from "@/services/audit.service";
import { resolveStoreId, resolveUserId } from "@/lib/store-resolver";

export class OrderService {
  /**
   * Validates state machine status transitions for Orders.
   */
  static isValidStatusTransition(currentStatus: OrderStatus, newStatus: OrderStatus): boolean {
    if (currentStatus === newStatus) return true;

    switch (currentStatus) {
      case "DRAFT":
        return ["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"].includes(newStatus);
      case "HELD":
        return ["DRAFT", "PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"].includes(newStatus);
      case "PENDING":
        return ["CONFIRMED", "PROCESSING", "COMPLETED", "CANCELLED"].includes(newStatus);
      case "CONFIRMED":
        return ["PROCESSING", "PACKED", "READY_FOR_PICKUP", "OUT_FOR_DELIVERY", "COMPLETED", "CANCELLED"].includes(newStatus);
      case "PROCESSING":
        return ["PACKED", "READY_FOR_PICKUP", "OUT_FOR_DELIVERY", "COMPLETED", "CANCELLED"].includes(newStatus);
      case "PACKED":
        return ["READY_FOR_PICKUP", "OUT_FOR_DELIVERY", "DELIVERED", "COMPLETED", "CANCELLED"].includes(newStatus);
      case "READY_FOR_PICKUP":
        return ["COMPLETED", "CANCELLED"].includes(newStatus);
      case "OUT_FOR_DELIVERY":
        return ["DELIVERED", "COMPLETED", "CANCELLED"].includes(newStatus);
      case "DELIVERED":
        return ["COMPLETED", "PARTIALLY_REFUNDED", "REFUNDED"].includes(newStatus);
      case "COMPLETED":
        return ["VOIDED", "PARTIALLY_REFUNDED", "REFUNDED"].includes(newStatus);
      case "PARTIALLY_REFUNDED":
        return ["REFUNDED"].includes(newStatus);
      case "CANCELLED":
      case "VOIDED":
      case "REFUNDED":
      default:
        return false; // Terminal states
    }
  }

  /**
   * Updates an Order's fulfillment/operational status and appends to OrderStatusHistory timeline.
   */
  static async updateOrderStatus(
    storeId: string,
    userId: string,
    orderId: string,
    newStatus: OrderStatus,
    notes?: string
  ) {
    const actualStoreId = await resolveStoreId(storeId);
    const actualUserId = await resolveUserId(userId);

    const order = await prisma.order.findFirst({
      where: { id: orderId, storeId: actualStoreId },
    });
    if (!order) throw new Error("Order record not found");

    if (!this.isValidStatusTransition(order.status as any, newStatus)) {
      throw new Error(`Invalid status transition from "${order.status}" to "${newStatus}"`);
    }

    return prisma.$transaction(async (tx) => {
      const updated = await tx.order.update({
        where: { id: orderId },
        data: {
          status: newStatus,
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId,
          status: newStatus,
          notes: notes || `Order status updated to ${newStatus}`,
          createdById: actualUserId,
        },
      });

      await tx.auditLog.create({
        data: {
          storeId: actualStoreId,
          userId: actualUserId,
          action: "ORDER_STATUS_UPDATE",
          entity: "Order",
          entityId: orderId,
          oldValues: JSON.stringify({ status: order.status }),
          newValues: JSON.stringify({ status: newStatus, notes }),
        },
      });

      return updated;
    });
  }

  /**
   * Retrieves paginated list of Orders with server-side filtering.
   */
  static async listOrders(
    storeId: string,
    params: OrderFilterParams = {}
  ): Promise<OrderListResult> {
    const actualStoreId = await resolveStoreId(storeId);
    const page = Math.max(1, params.page || 1);
    const pageSize = Math.min(100, Math.max(1, params.pageSize || 10));
    const skip = (page - 1) * pageSize;

    const where: Prisma.OrderWhereInput = { storeId: actualStoreId };

    if (params.search) {
      const q = params.search.trim();
      where.OR = [
        { orderNumber: { contains: q } },
        { customer: { name: { contains: q } } },
        { customer: { phone: { contains: q } } },
        { cashier: { name: { contains: q } } },
      ];
    }

    if (params.source && params.source !== "ALL") {
      where.source = params.source;
    }

    if (params.status && params.status !== "ALL") {
      where.status = params.status;
    }

    if (params.paymentStatus && params.paymentStatus !== "ALL") {
      where.paymentStatus = params.paymentStatus;
    }

    if (params.startDate || params.endDate) {
      where.createdAt = {
        ...(params.startDate ? { gte: new Date(params.startDate) } : {}),
        ...(params.endDate ? { lte: new Date(params.endDate) } : {}),
      };
    }

    if (params.customerId) {
      where.customerId = params.customerId;
    }

    const [total, records] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: "desc" },
        include: {
          store: { select: { name: true } },
          cashier: { select: { name: true } },
          customer: { select: { name: true, phone: true } },
          items: { select: { id: true } },
        },
      }),
    ]);

    const items: OrderListItem[] = records.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      clientTransactionId: o.clientTransactionId,
      storeId: o.storeId,
      storeName: o.store.name,
      source: o.source as any,
      channel: o.channel as any,
      cashierName: o.cashier?.name || "Online / Self-Checkout",
      customerName: o.customer?.name || "Walk-in Customer",
      customerPhone: o.customer?.phone || null,
      itemCount: o.items.length,
      subtotal: Number(o.subtotal),
      discount: Number(o.discount),
      tax: Number(o.tax),
      roundOff: Number(o.roundOff),
      total: Number(o.total),
      paidAmount: Number(o.paidAmount),
      dueAmount: Number(o.dueAmount),
      changeAmount: Number(o.changeAmount),
      status: o.status as any,
      paymentStatus: o.paymentStatus as any,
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
   * Retrieves full Order details with item snapshots, payments, and refunds.
   */
  static async getOrderById(id: string, storeId: string): Promise<OrderDetail> {
    const actualStoreId = await resolveStoreId(storeId);
    const o = await prisma.order.findFirst({
      where: { id, storeId: actualStoreId },
      include: {
        store: { select: { name: true, address: true, phone: true, gstNumber: true } },
        cashier: { select: { name: true } },
        customer: { select: { name: true, phone: true, email: true } },
        items: true,
        payments: { include: { createdBy: { select: { name: true } } } },
        returns: {
          include: {
            refunds: true,
          },
        },
      },
    });

    if (!o) throw new Error("Order record not found");

    const refundsList = o.returns.flatMap((r) =>
      r.refunds.map((ref) => ({
        id: ref.id,
        storeId: ref.storeId,
        returnId: ref.returnId,
        paymentId: ref.paymentId,
        amount: Number(ref.amount),
        method: ref.method as any,
        reference: ref.reference,
        createdAt: ref.createdAt.toISOString(),
      }))
    );

    const alreadyRefundedAmount = refundsList.reduce((sum, r) => sum + r.amount, 0);
    const paidAmount = Number(o.paidAmount);
    const refundableAmount = Math.max(0, paidAmount - alreadyRefundedAmount);

    return {
      id: o.id,
      orderNumber: o.orderNumber,
      clientTransactionId: o.clientTransactionId,
      storeId: o.storeId,
      storeName: o.store.name,
      storeAddress: o.store.address,
      storePhone: o.store.phone,
      storeGst: o.store.gstNumber,
      source: o.source as any,
      channel: o.channel as any,
      cashierId: o.cashierId || null,
      cashierName: o.cashier?.name || "Online / Self-Checkout",
      customerId: o.customerId,
      customerName: o.customer?.name || "Walk-in Customer",
      customerPhone: o.customer?.phone || null,
      customerEmail: o.customer?.email || null,
      subtotal: Number(o.subtotal),
      discount: Number(o.discount),
      tax: Number(o.tax),
      roundOff: Number(o.roundOff),
      total: Number(o.total),
      paidAmount,
      dueAmount: Number(o.dueAmount),
      changeAmount: Number(o.changeAmount),
      refundableAmount,
      alreadyRefundedAmount,
      status: o.status as any,
      paymentStatus: o.paymentStatus as any,
      notes: o.notes,
      createdAt: o.createdAt.toISOString(),
      updatedAt: o.updatedAt.toISOString(),
      items: o.items.map((i) => ({
        id: i.id,
        orderId: i.orderId,
        productId: i.productId,
        variantId: i.variantId,
        productNameSnapshot: i.productNameSnapshot,
        skuSnapshot: i.skuSnapshot,
        barcodeSnapshot: i.barcodeSnapshot,
        quantity: Number(i.quantity),
        unitPrice: Number(i.unitPrice),
        mrp: Number(i.mrp),
        discount: Number(i.discount),
        taxRate: Number(i.taxRate),
        taxAmount: Number(i.taxAmount),
        total: Number(i.total),
      })),
      payments: o.payments.map((p) => ({
        id: p.id,
        storeId: p.storeId,
        orderId: p.orderId,
        method: p.method as any,
        amount: Number(p.amount),
        transactionReference: p.transactionReference,
        status: p.status as any,
        paidAt: p.paidAt.toISOString(),
        createdByName: p.createdBy?.name || undefined,
      })),
      refunds: refundsList,
    };
  }

  /**
   * Cancels an unpaid or pending Order.
   */
  static async cancelOrder(storeId: string, userId: string, orderId: string, reason: string) {
    const actualStoreId = await resolveStoreId(storeId);
    const actualUserId = await resolveUserId(userId);

    const order = await prisma.order.findFirst({ where: { id: orderId, storeId: actualStoreId } });
    if (!order) throw new Error("Order record not found");

    if (!this.isValidStatusTransition(order.status as any, "CANCELLED")) {
      throw new Error(`Cannot cancel order in status "${order.status}". Completed orders must be voided or refunded.`);
    }

    const updated = await prisma.order.update({
      where: { id: orderId },
      data: {
        status: "CANCELLED",
        notes: order.notes ? `${order.notes} | CANCELLED: ${reason}` : `CANCELLED: ${reason}`,
      },
    });

    await AuditService.logSecurityEvent({
      storeId: actualStoreId,
      userId: actualUserId,
      action: "ORDER_CANCEL",
      entity: "Order",
      entityId: orderId,
      oldValues: { status: order.status },
      newValues: { status: "CANCELLED", reason },
    });

    return updated;
  }
}

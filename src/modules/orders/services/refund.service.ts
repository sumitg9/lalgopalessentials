import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { PaymentMethod } from "@/types/prisma-enums";
import { RefundInput } from "@/types/orders.types";
import { InventoryService } from "@/modules/inventory/services/inventory.service";
import { AuditService } from "@/services/audit.service";
import { OrderService } from "./order.service";

export class RefundService {
  /**
   * Processes a full or partial refund for a completed Order.
   * Restocks sellable inventory atomically and records security audit log.
   */
  static async createRefund(storeId: string, userId: string, input: RefundInput) {
    const { orderId, amount, method, reason, restockInventory } = input;

    if (!reason || !reason.trim()) {
      throw new Error("Mandatory reason is required to process a refund");
    }

    if (amount <= 0) {
      throw new Error("Refund amount must be greater than zero");
    }

    // 1. Fetch Order & Calculate Maximum Refundable Amount
    const order = await OrderService.getOrderById(orderId, storeId);

    if (order.status === "VOIDED" || order.status === "CANCELLED") {
      throw new Error(`Cannot process refund for order in status "${order.status}"`);
    }

    const requestedDec = new Prisma.Decimal(amount);
    const refundableDec = new Prisma.Decimal(order.refundableAmount);

    if (requestedDec.gt(refundableDec)) {
      throw new Error(
        `Requested refund (₹${amount.toFixed(2)}) exceeds maximum refundable balance (₹${order.refundableAmount.toFixed(2)})`
      );
    }

    // 2. Execute Atomic Database Transaction
    return prisma.$transaction(async (tx) => {
      const returnNumber = `RET-${Date.now()}`;

      // A. Create Return Record
      const returnRec = await tx.return.create({
        data: {
          storeId,
          orderId,
          returnNumber,
          reason,
          status: "COMPLETED",
          subtotal: requestedDec,
          refundAmount: requestedDec,
          createdById: userId,
        },
      });

      // B. Create Refund Payment Record
      const refundRec = await tx.refund.create({
        data: {
          storeId,
          returnId: returnRec.id,
          amount: requestedDec,
          method,
          reference: `REFUND-${order.orderNumber}`,
        },
      });

      // C. Update Order Payment Status & Order Status
      const newAlreadyRefunded = order.alreadyRefundedAmount + amount;
      const isFullRefund = newAlreadyRefunded >= order.paidAmount;
      const newStatus = isFullRefund ? "REFUNDED" : "PARTIALLY_REFUNDED";
      const newPaymentStatus = isFullRefund ? "REFUNDED" : "PARTIALLY_REFUNDED";

      await tx.order.update({
        where: { id: orderId },
        data: {
          status: newStatus,
          paymentStatus: newPaymentStatus,
          notes: order.notes ? `${order.notes} | REFUND: ₹${amount} (${reason})` : `REFUND: ₹${amount} (${reason})`,
        },
      });

      // D. Restock Sellable Inventory if requested
      if (restockInventory && order.items.length > 0) {
        for (const item of order.items) {
          await InventoryService.increaseStock(
            storeId,
            userId,
            item.productId,
            item.quantity,
            item.unitPrice,
            "SALE_RETURN",
            item.variantId || undefined,
            `Refund Return #${returnNumber} for Order #${order.orderNumber}`,
            undefined,
            "ORDER_REFUND",
            orderId
          );
        }
      }

      // E. Record Security Audit Log Entry
      await AuditService.logSecurityEvent({
        storeId,
        userId,
        action: "ORDER_REFUND",
        entity: "Refund",
        entityId: refundRec.id,
        oldValues: { orderStatus: order.status, alreadyRefunded: order.alreadyRefundedAmount },
        newValues: { refundAmount: amount, isFullRefund, newStatus, reason },
      });

      return refundRec;
    });
  }
}

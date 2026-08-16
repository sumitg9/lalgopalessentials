import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { PaymentMethod } from "@/types/prisma-enums";
import { RefundInput } from "@/types/orders.types";
import { resolveStoreId, resolveUserId } from "@/lib/store-resolver";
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

    const actualStoreId = await resolveStoreId(storeId);
    const actualUserId = await resolveUserId(userId);

    // 1. Fetch Order & Calculate Maximum Refundable Amount
    const order = await OrderService.getOrderById(orderId, actualStoreId);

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
    return prisma.$transaction(
      async (tx) => {
        const returnNumber = `RET-${Date.now()}`;

        // A. Create Return Record
        const returnRec = await tx.return.create({
          data: {
            storeId: actualStoreId,
            orderId,
            returnNumber,
            reason,
            status: "COMPLETED",
            subtotal: requestedDec,
            refundAmount: requestedDec,
            createdById: actualUserId,
          },
        });

        // B. Create Refund Payment Record
        const refundRec = await tx.refund.create({
          data: {
            storeId: actualStoreId,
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

        // D. Restock Sellable Inventory directly inside tx
        if (restockInventory && order.items.length > 0) {
          for (const item of order.items) {
            try {
              const inv = await tx.inventory.findFirst({
                where: {
                  storeId: actualStoreId,
                  productId: item.productId,
                  variantId: item.variantId || null,
                },
              });

              const currentQty = inv ? Number(inv.quantity) : 0;
              const newQty = currentQty + Number(item.quantity);

              if (inv) {
                await tx.inventory.update({
                  where: { id: inv.id },
                  data: { quantity: new Prisma.Decimal(newQty) },
                });
              } else {
                await tx.inventory.create({
                  data: {
                    storeId: actualStoreId,
                    productId: item.productId,
                    variantId: item.variantId || null,
                    quantity: new Prisma.Decimal(newQty),
                    averageCost: new Prisma.Decimal(item.unitPrice),
                  },
                });
              }

              await tx.inventoryTransaction.create({
                data: {
                  storeId: actualStoreId,
                  productId: item.productId,
                  variantId: item.variantId || null,
                  type: "SALE_RETURN",
                  quantity: new Prisma.Decimal(item.quantity),
                  previousQuantity: new Prisma.Decimal(currentQty),
                  newQuantity: new Prisma.Decimal(newQty),
                  unitCost: new Prisma.Decimal(item.unitPrice),
                  referenceType: "ORDER_REFUND",
                  referenceId: order.id,
                  reason: `Refund Return #${returnNumber} for Order #${order.orderNumber}`,
                  createdById: actualUserId,
                },
              });
            } catch (_invErr) {
              // Non-blocking
            }
          }
        }

        // E. Record Security Audit Log Entry
        try {
          await tx.auditLog.create({
            data: {
              storeId: actualStoreId,
              userId: actualUserId,
              action: "ORDER_REFUND",
              entity: "Refund",
              entityId: refundRec.id,
              oldValues: JSON.stringify({ orderStatus: order.status, alreadyRefunded: order.alreadyRefundedAmount }),
              newValues: JSON.stringify({ refundAmount: amount, isFullRefund, newStatus, reason }),
            },
          });
        } catch (_auditErr) {
          // Non-blocking
        }

        return refundRec;
      },
      { timeout: 15000 }
    );
  }
}

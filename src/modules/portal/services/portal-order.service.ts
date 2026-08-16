import { prisma } from "@/lib/prisma";
import { resolveStoreId } from "@/lib/store-resolver";
import { CartService } from "./cart.service";
import { OrderStatus, PaymentStatus, OrderChannel, OrderSource } from "@/types/prisma-enums";
import { InventoryCostingService } from "@/modules/inventory/services/inventory-costing.service";

export interface PortalOrderListItemDto {
  id: string;
  orderNumber: string;
  createdAt: string;
  total: number;
  subtotal: number;
  discount: number;
  itemCount: number;
  channel: OrderChannel;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  firstItemName: string;
  itemThumbnailUrl?: string | null;
}

export interface OrderTimelineStep {
  status: string;
  label: string;
  description: string;
  timestamp: string | null;
  isCompleted: boolean;
  isCurrent: boolean;
}

export interface PortalOrderDetailDto {
  id: string;
  orderNumber: string;
  createdAt: string;
  updatedAt: string;
  channel: OrderChannel;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  canCancel: boolean;
  notes?: string | null;
  pricing: {
    subtotal: number;
    itemDiscounts: number;
    couponDiscount: number;
    rewardDiscount: number;
    cashbackDiscount: number;
    deliveryFee: number;
    tax: number;
    roundOff: number;
    total: number;
    paidAmount: number;
    dueAmount: number;
  };
  items: {
    id: string;
    productId: string;
    productName: string;
    sku: string;
    quantity: number;
    unitPrice: number;
    mrp: number;
    discount: number;
    total: number;
    imageUrl?: string | null;
  }[];
  deliveryAddress?: {
    id: string;
    label: string;
    name?: string | null;
    phone?: string | null;
    addressLine1: string;
    addressLine2?: string | null;
    city: string;
    state: string;
    postalCode: string;
    landmark?: string | null;
  } | null;
  payment?: {
    method: string;
    status: string;
    amount: number;
    transactionReference?: string | null;
    paidAt?: string | null;
  } | null;
  timeline: OrderTimelineStep[];
  historyLogs: {
    id: string;
    status: string;
    notes?: string | null;
    createdAt: string;
  }[];
}

export class PortalOrderService {
  /**
   * Retrieves paginated/filtered list of orders for a logged-in customer.
   */
  static async getCustomerOrders(
    customerId: string,
    statusFilter?: string
  ): Promise<PortalOrderListItemDto[]> {
    if (!customerId) {
      throw new Error("Customer ID is required");
    }

    const where: any = {
      customerId,
      deletedAt: undefined,
    };

    if (statusFilter && statusFilter !== "ALL") {
      if (statusFilter === "DELIVERED") {
        where.status = { in: ["COMPLETED", "DELIVERED"] };
      } else {
        where.status = statusFilter;
      }
    }

    const orders = await prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        items: {
          include: {
            product: {
              include: {
                images: {
                  where: { isPrimary: true },
                  take: 1,
                },
              },
            },
          },
        },
      },
    });

    return orders.map((order) => {
      const firstItem = order.items[0];
      const totalQty = order.items.reduce((sum, item) => sum + Number(item.quantity), 0);

      return {
        id: order.id,
        orderNumber: order.orderNumber,
        createdAt: order.createdAt.toISOString(),
        total: Number(order.total),
        subtotal: Number(order.subtotal),
        discount: Number(order.discount) + Number(order.couponDiscount) + Number(order.rewardDiscount) + Number(order.cashbackDiscount),
        itemCount: totalQty,
        channel: order.channel as OrderChannel,
        status: order.status as OrderStatus,
        paymentStatus: order.paymentStatus as PaymentStatus,
        firstItemName: firstItem ? firstItem.productNameSnapshot : "Order Items",
        itemThumbnailUrl: firstItem?.product?.images[0]?.url || null,
      };
    });
  }

  /**
   * Retrieves single order details with strict security check (only owner customer can view).
   */
  static async getCustomerOrderById(
    customerId: string,
    orderId: string
  ): Promise<PortalOrderDetailDto> {
    if (!customerId || !orderId) {
      throw new Error("Invalid customer or order ID");
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: {
          include: {
            product: {
              include: {
                images: {
                  where: { isPrimary: true },
                  take: 1,
                },
              },
            },
          },
        },
        deliveryAddress: true,
        payments: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
        statusHistory: {
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!order) {
      throw new Error("Order not found");
    }

    // Strict multi-tenant security verification
    if (order.customerId !== customerId) {
      throw new Error("Unauthorized: You do not have permission to view this order");
    }

    const canCancel = order.status === "PENDING" || order.status === "CONFIRMED";

    // Build timeline progression
    const historyMap = new Map<string, string>();
    for (const h of order.statusHistory) {
      historyMap.set(h.status, h.createdAt.toISOString());
    }

    const isPickup = order.channel === "ONLINE_PICKUP";
    const baseTimeline = [
      { key: "PENDING", label: "Order Placed", desc: "Order details received by store" },
      { key: "CONFIRMED", label: "Order Confirmed", desc: "Payment verified and store confirmed" },
      { key: "PROCESSING", label: "Processing & Packing", desc: "Items picked and packed at Siliguri store" },
      {
        key: isPickup ? "READY_FOR_PICKUP" : "OUT_FOR_DELIVERY",
        label: isPickup ? "Ready for Pickup" : "Out for Delivery",
        desc: isPickup ? "Available at South Deshbandhu Para store" : "Handed over to delivery agent",
      },
      {
        key: "COMPLETED",
        label: isPickup ? "Picked Up" : "Delivered",
        desc: "Order fulfilled successfully",
      },
    ];

    const currentStatus = order.status;
    const isCancelled = currentStatus === "CANCELLED";

    const timeline: OrderTimelineStep[] = isCancelled
      ? [
          {
            status: "CANCELLED",
            label: "Order Cancelled",
            description: "Order was cancelled and inventory restored",
            timestamp: historyMap.get("CANCELLED") || order.updatedAt.toISOString(),
            isCompleted: true,
            isCurrent: true,
          },
        ]
      : baseTimeline.map((step, idx) => {
          const timestamp = historyMap.get(step.key) || null;
          const statusOrder = ["PENDING", "CONFIRMED", "PROCESSING", isPickup ? "READY_FOR_PICKUP" : "OUT_FOR_DELIVERY", "COMPLETED"];
          const currentIdx = statusOrder.indexOf(currentStatus);
          const stepIdx = statusOrder.indexOf(step.key);

          const isCompleted = stepIdx !== -1 && currentIdx !== -1 && stepIdx <= currentIdx;
          const isCurrent = step.key === currentStatus;

          return {
            status: step.key,
            label: step.label,
            description: step.desc,
            timestamp: timestamp || (isCompleted ? order.createdAt.toISOString() : null),
            isCompleted,
            isCurrent,
          };
        });

    return {
      id: order.id,
      orderNumber: order.orderNumber,
      createdAt: order.createdAt.toISOString(),
      updatedAt: order.updatedAt.toISOString(),
      channel: order.channel as OrderChannel,
      status: order.status as OrderStatus,
      paymentStatus: order.paymentStatus as PaymentStatus,
      canCancel,
      notes: order.notes,
      pricing: {
        subtotal: Number(order.subtotal),
        itemDiscounts: Number(order.discount),
        couponDiscount: Number(order.couponDiscount),
        rewardDiscount: Number(order.rewardDiscount),
        cashbackDiscount: Number(order.cashbackDiscount),
        deliveryFee: Number(order.deliveryFee),
        tax: Number(order.tax),
        roundOff: Number(order.roundOff),
        total: Number(order.total),
        paidAmount: Number(order.paidAmount),
        dueAmount: Number(order.dueAmount),
      },
      items: order.items.map((item) => ({
        id: item.id,
        productId: item.productId,
        productName: item.productNameSnapshot,
        sku: item.skuSnapshot,
        quantity: Number(item.quantity),
        unitPrice: Number(item.unitPrice),
        mrp: Number(item.mrp),
        discount: Number(item.discount),
        total: Number(item.total),
        imageUrl: item.product?.images[0]?.url || null,
      })),
      deliveryAddress: order.deliveryAddress
        ? {
            id: order.deliveryAddress.id,
            label: order.deliveryAddress.label,
            name: order.deliveryAddress.name,
            phone: order.deliveryAddress.phone,
            addressLine1: order.deliveryAddress.addressLine1,
            addressLine2: order.deliveryAddress.addressLine2,
            city: order.deliveryAddress.city,
            state: order.deliveryAddress.state,
            postalCode: order.deliveryAddress.postalCode,
            landmark: order.deliveryAddress.landmark,
          }
        : null,
      payment: order.payments[0]
        ? {
            method: order.payments[0].method,
            status: order.payments[0].status,
            amount: Number(order.payments[0].amount),
            transactionReference: order.payments[0].transactionReference,
            paidAt: order.payments[0].paidAt ? order.payments[0].paidAt.toISOString() : null,
          }
        : null,
      timeline,
      historyLogs: order.statusHistory.map((h) => ({
        id: h.id,
        status: h.status,
        notes: h.notes,
        createdAt: h.createdAt.toISOString(),
      })),
    };
  }

  /**
   * Reorders items from an existing order into customer's active cart with live stock/price revalidation.
   */
  static async reorderItems(
    customerId: string,
    storeId: string,
    orderId: string
  ) {
    const actualStoreId = await resolveStoreId(storeId);
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) {
      throw new Error("Order not found");
    }

    if (order.customerId !== customerId) {
      throw new Error("Unauthorized: You do not have permission to reorder this order");
    }

    let addedCount = 0;
    const skippedItems: string[] = [];

    for (const item of order.items) {
      try {
        const product = await prisma.product.findUnique({
          where: { id: item.productId },
        });

        if (!product || !product.isActive || product.deletedAt !== null) {
          skippedItems.push(`${item.productNameSnapshot} (Discontinued)`);
          continue;
        }

        const inv = await prisma.inventory.findFirst({
          where: {
            storeId: actualStoreId,
            productId: item.productId,
            variantId: item.variantId || null,
          },
        });

        const available = inv ? Number(inv.quantity) - Number(inv.reservedQuantity) : 0;
        if (available <= 0) {
          skippedItems.push(`${item.productNameSnapshot} (Out of Stock)`);
          continue;
        }

        const qtyToAdd = Math.min(Number(item.quantity), available);
        await CartService.addItem(
          actualStoreId,
          customerId,
          item.productId,
          item.variantId || null,
          qtyToAdd
        );
        addedCount++;
      } catch (err: any) {
        skippedItems.push(`${item.productNameSnapshot} (${err.message})`);
      }
    }

    return {
      success: true,
      addedCount,
      skippedCount: skippedItems.length,
      skippedItems,
    };
  }

  /**
   * Cancels a pending or confirmed order and atomically restores inventory and balances.
   */
  static async cancelOrder(
    customerId: string,
    orderId: string,
    reason?: string
  ) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: true,
        rewardTxns: true,
        cashbackTxns: true,
      },
    });

    if (!order) {
      throw new Error("Order not found");
    }

    if (order.customerId !== customerId) {
      throw new Error("Unauthorized: You do not have permission to cancel this order");
    }

    if (order.status !== "PENDING" && order.status !== "CONFIRMED") {
      throw new Error(
        `Order cannot be cancelled in its current state (${order.status}). Please contact support.`
      );
    }

    return prisma.$transaction(async (tx) => {
      // 1. Mark Order as CANCELLED
      const updatedOrder = await tx.order.update({
        where: { id: order.id },
        data: {
          status: "CANCELLED",
        },
      });

      // 2. Restore Inventory and FIFO Batch Allocations for each item
      for (const item of order.items) {
        await InventoryCostingService.restoreBatch({ orderItemId: item.id, reason }, tx);

        const inv = await tx.inventory.findFirst({
          where: {
            storeId: order.storeId,
            productId: item.productId,
            variantId: item.variantId || null,
          },
        });

        if (inv) {
          const newQty = Number(inv.quantity) + Number(item.quantity);
          await tx.inventory.update({
            where: { id: inv.id },
            data: { quantity: newQty },
          });

          await tx.inventoryTransaction.create({
            data: {
              storeId: order.storeId,
              productId: item.productId,
              variantId: item.variantId || null,
              type: "RETURN_RESTOCK",
              quantity: item.quantity,
              previousQuantity: inv.quantity,
              newQuantity: newQty,
              unitCost: inv.averageCost,
              referenceType: "ORDER_CANCEL",
              referenceId: order.id,
              reason: reason || "Customer order cancellation",
            },
          });
        }
      }

      // 3. Reverse Redeemed Reward Points
      if (Number(order.rewardDiscount) > 0) {
        const pointsToRestore = Math.round(Number(order.rewardDiscount) * 10); // 100 pts = ₹10 -> 10 pts = ₹1
        const rewardAccount = await tx.rewardAccount.findUnique({ where: { customerId } });
        if (rewardAccount) {
          const restoredBal = rewardAccount.pointsBalance + pointsToRestore;
          await tx.rewardAccount.update({
            where: { customerId },
            data: {
              pointsBalance: restoredBal,
              lifetimeRedeemed: Math.max(0, rewardAccount.lifetimeRedeemed - pointsToRestore),
            },
          });

          await tx.rewardTransaction.create({
            data: {
              customerId,
              orderId: order.id,
              type: "BONUS",
              points: pointsToRestore,
              balanceAfter: restoredBal,
              description: `Restored ${pointsToRestore} reward points from cancelled order #${order.orderNumber}`,
            },
          });
        }
      }

      // 4. Reverse Cashback if used
      if (Number(order.cashbackDiscount) > 0) {
        const cbToRestore = Number(order.cashbackDiscount);
        const cbAccount = await tx.cashbackAccount.findUnique({ where: { customerId } });
        if (cbAccount) {
          const restoredBal = Number((Number(cbAccount.balance) + cbToRestore).toFixed(2));
          await tx.cashbackAccount.update({
            where: { customerId },
            data: {
              balance: restoredBal,
              lifetimeUsed: Math.max(0, Number((Number(cbAccount.lifetimeUsed) - cbToRestore).toFixed(2))),
            },
          });

          await tx.cashbackTransaction.create({
            data: {
              customerId,
              orderId: order.id,
              type: "EARNED",
              amount: cbToRestore,
              balanceAfter: restoredBal,
              description: `Refunded ₹${cbToRestore.toFixed(2)} cashback from cancelled order #${order.orderNumber}`,
            },
          });
        }
      }

      // 5. Add status history record
      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          status: "CANCELLED",
          notes: `Order cancelled by customer. Reason: ${reason || "Customer requested cancellation"}`,
        },
      });

      return updatedOrder;
    });
  }
}

import { prisma } from "@/lib/prisma";
import { CustomerDashboardData, RecentOrderSummary, CustomerOfferDto } from "@/types/portal.types";
import { CashbackService } from "@/modules/rewards/services/cashback.service";
import { LoyaltyService } from "@/modules/loyalty/services/loyalty.service";
import { CartService } from "./cart.service";
import { resolveStoreId } from "@/lib/store-resolver";

export class CustomerDashboardService {
  /**
   * Aggregates all dashboard metrics, wallet balances, active tracking orders,
   * recent order history, and available offers strictly scoped to the authenticated user.
   */
  static async getDashboardData(userId: string, storeId?: string): Promise<CustomerDashboardData> {
    if (!userId) {
      throw new Error("Unauthorized: User ID required for customer dashboard");
    }

    const actualStoreId = await resolveStoreId(storeId || "cmsu2u68y0000r6yo5x12tu79");

    // 1. Resolve Customer Profile by User ID (Strict Scoping)
    let customer = await prisma.customer.findFirst({
      where: { userId, deletedAt: null },
    });

    if (!customer) {
      // Auto-create Customer profile if user exists but lacks CRM link
      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user) throw new Error("User record not found");

      const count = await prisma.customer.count({ where: { storeId: actualStoreId } });
      const customerCode = `CUST-${(count + 1).toString().padStart(5, "0")}`;

      customer = await prisma.customer.create({
        data: {
          storeId: actualStoreId,
          userId: user.id,
          customerCode,
          name: user.name,
          email: user.email,
          phone: user.phone || `98320${Math.floor(10000 + Math.random() * 90000)}`,
          customerType: "INDIVIDUAL",
          status: "ACTIVE",
          communicationPreferences: JSON.stringify({ sms: true, email: true, whatsapp: true }),
        },
      });
    }

    const customerId = customer.id;

    // 2. Fetch Wallet & Cashback Data
    const cashbackAccount = await CashbackService.getAccountByCustomerId(customerId);
    const cashbackTxnsResult = await CashbackService.listTransactions(customerId, 1, 3);

    // 3. Fetch Loyalty Rewards Data
    const rewardAccount = await LoyaltyService.getAccountByCustomerId(customerId, actualStoreId);
    const rewardTxns = await prisma.rewardTransaction.findMany({
      where: { customerId },
      orderBy: { createdAt: "desc" },
      take: 3,
    });

    // Compute Tier based on lifetime points
    let tier: "SILVER" | "GOLD" | "PLATINUM" = "SILVER";
    if (rewardAccount.lifetimeEarned >= 2000) tier = "PLATINUM";
    else if (rewardAccount.lifetimeEarned >= 500) tier = "GOLD";

    // 4. Fetch Active In-Flight Orders (Fulfillment in progress)
    const inFlightStatuses = ["PENDING", "CONFIRMED", "PROCESSING", "PACKED", "READY_FOR_PICKUP", "OUT_FOR_DELIVERY"];
    const activeOrdersRaw = await prisma.order.findMany({
      where: {
        customerId,
        status: { in: inFlightStatuses },
      },
      include: {
        items: true,
        deliveryAddress: true,
        statusHistory: { orderBy: { createdAt: "asc" } },
      },
      orderBy: { createdAt: "desc" },
      take: 3,
    });

    const activeOrders: RecentOrderSummary[] = activeOrdersRaw.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      channel: o.channel as any,
      source: o.source as any,
      status: o.status as any,
      paymentStatus: o.paymentStatus as any,
      total: Number(o.total),
      subtotal: Number(o.subtotal),
      discount: Number(o.discount),
      itemCount: o.items.length,
      itemNames: o.items.map((i) => i.productNameSnapshot),
      items: o.items.map((i) => ({
        id: i.id,
        productId: i.productId,
        variantId: i.variantId,
        productName: i.productNameSnapshot,
        quantity: Number(i.quantity),
        unitPrice: Number(i.unitPrice),
        total: Number(i.total),
      })),
      createdAt: o.createdAt.toISOString(),
      deliveryAddressSummary: o.deliveryAddress
        ? `${o.deliveryAddress.addressLine1}, ${o.deliveryAddress.city} (${o.deliveryAddress.postalCode})`
        : null,
      statusTimeline: o.statusHistory.map((sh) => ({
        status: sh.status,
        notes: sh.notes,
        createdAt: sh.createdAt.toISOString(),
      })),
    }));

    // 5. Fetch Recent Completed / Historical Orders
    const recentOrdersRaw = await prisma.order.findMany({
      where: { customerId },
      include: {
        items: true,
        deliveryAddress: true,
        statusHistory: { orderBy: { createdAt: "asc" } },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    });

    const recentOrders: RecentOrderSummary[] = recentOrdersRaw.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      channel: o.channel as any,
      source: o.source as any,
      status: o.status as any,
      paymentStatus: o.paymentStatus as any,
      total: Number(o.total),
      subtotal: Number(o.subtotal),
      discount: Number(o.discount),
      itemCount: o.items.length,
      itemNames: o.items.map((i) => i.productNameSnapshot),
      items: o.items.map((i) => ({
        id: i.id,
        productId: i.productId,
        variantId: i.variantId,
        productName: i.productNameSnapshot,
        quantity: Number(i.quantity),
        unitPrice: Number(i.unitPrice),
        total: Number(i.total),
      })),
      createdAt: o.createdAt.toISOString(),
      deliveryAddressSummary: o.deliveryAddress
        ? `${o.deliveryAddress.addressLine1}, ${o.deliveryAddress.city} (${o.deliveryAddress.postalCode})`
        : null,
      statusTimeline: o.statusHistory.map((sh) => ({
        status: sh.status,
        notes: sh.notes,
        createdAt: sh.createdAt.toISOString(),
      })),
    }));

    // 6. Fetch Available Coupons & Public Discounts
    const now = new Date();
    const [couponsRaw, discountsRaw] = await Promise.all([
      prisma.coupon.findMany({
        where: {
          storeId: actualStoreId,
          isActive: true,
          startDate: { lte: now },
          endDate: { gte: now },
        },
        take: 4,
      }),
      prisma.discount.findMany({
        where: {
          storeId: actualStoreId,
          isActive: true,
          startDate: { lte: now },
          endDate: { gte: now },
        },
        take: 4,
      }),
    ]);

    const availableOffers: CustomerOfferDto[] = [
      ...couponsRaw.map((c: any) => ({
        id: c.id,
        code: c.code,
        title: `${c.type === "PERCENTAGE" ? `${c.value}% OFF` : `₹${c.value} FLAT OFF`}`,
        description: `Apply coupon on orders above ₹${Number(c.minPurchase)}`,
        discountType: c.type as "PERCENTAGE" | "FIXED_AMOUNT",
        discountValue: Number(c.value),
        minPurchase: Number(c.minPurchase),
        maxDiscount: c.maxDiscount ? Number(c.maxDiscount) : null,
        validTill: c.endDate.toISOString(),
        isCoupon: true,
      })),
      ...discountsRaw.map((d: any) => ({
        id: d.id,
        title: d.name,
        description: `Store promotion: ${d.type === "PERCENTAGE" ? `${d.value}% discount` : `₹${d.value} discount`}`,
        discountType: d.type as "PERCENTAGE" | "FIXED_AMOUNT",
        discountValue: Number(d.value),
        minPurchase: 0,
        maxDiscount: null,
        validTill: d.endDate.toISOString(),
        isCoupon: false,
      })),
    ];

    // 7. Saved Addresses Count
    const savedAddressesCount = await prisma.customerAddress.count({
      where: { customerId },
    });

    // 8. Active Cart Count
    const cart = await CartService.getCart(actualStoreId, customerId);

    return {
      customer: {
        id: customer.id,
        userId: customer.userId || userId,
        storeId: customer.storeId,
        customerCode: customer.customerCode || undefined,
        name: customer.name,
        email: customer.email || undefined,
        phone: customer.phone,
        customerType: customer.customerType,
        status: customer.status,
        createdAt: customer.createdAt.toISOString(),
      },
      wallet: {
        cashbackBalance: cashbackAccount.balance,
        lifetimeCashbackEarned: cashbackAccount.lifetimeEarned,
        lifetimeCashbackUsed: cashbackAccount.lifetimeUsed,
        recentCashbackTransactions: cashbackTxnsResult.items,
      },
      loyalty: {
        pointsBalance: rewardAccount.pointsBalance,
        monetaryValue: Math.floor(rewardAccount.pointsBalance / 100) * 10,
        tier,
        lifetimeEarned: rewardAccount.lifetimeEarned,
        lifetimeRedeemed: rewardAccount.lifetimeRedeemed,
        recentRewardTransactions: rewardTxns.map((rt) => ({
          id: rt.id,
          type: rt.type,
          points: rt.points,
          balanceAfter: rt.balanceAfter,
          description: rt.description,
          createdAt: rt.createdAt.toISOString(),
        })),
      },
      activeOrders,
      recentOrders,
      availableOffers,
      savedAddressesCount,
      cartItemCount: cart.itemCount,
    };
  }

  /**
   * 1-Click Quick Reorder: Copies items from a previous order into the customer's active cart.
   * Verifies strict ownership: Customer A cannot reorder Customer B's order.
   */
  static async quickReorder(userId: string, orderId: string, storeId?: string): Promise<{ reorderedCount: number; newCartCount: number }> {
    const actualStoreId = await resolveStoreId(storeId || "cmsu2u68y0000r6yo5x12tu79");

    const customer = await prisma.customer.findFirst({
      where: { userId, deletedAt: null },
    });
    if (!customer) throw new Error("Customer profile not found");

    // Strict Ownership Check
    const order = await prisma.order.findFirst({
      where: { id: orderId, customerId: customer.id },
      include: { items: true },
    });

    if (!order) {
      throw new Error("Order not found or access denied");
    }

    let addedCount = 0;
    for (const item of order.items) {
      try {
        await CartService.addItem(
          actualStoreId,
          customer.id,
          item.productId,
          item.variantId || null,
          Number(item.quantity)
        );
        addedCount++;
      } catch (_err) {
        // Skip unavailable/discontinued items gracefully
      }
    }

    const updatedCart = await CartService.getCart(actualStoreId, customer.id);
    return {
      reorderedCount: addedCount,
      newCartCount: updatedCart.itemCount,
    };
  }
}

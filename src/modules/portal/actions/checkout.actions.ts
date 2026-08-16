"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveStoreId } from "@/lib/store-resolver";
import { PortalCheckoutService } from "../services/portal-checkout.service";
import { AddressService } from "../services/address.service";
import { CartService } from "../services/cart.service";
import { LoyaltyService } from "@/modules/loyalty/services/loyalty.service";
import { CashbackService } from "@/modules/rewards/services/cashback.service";
import { PortalCheckoutCalculationInput, PortalCreateOrderInput } from "@/types/portal.types";

async function getAuthenticatedCustomerId(storeId: string) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    throw new Error("Authentication required to proceed to checkout");
  }

  const actualStoreId = await resolveStoreId(storeId);

  let customer = await prisma.customer.findFirst({
    where: { userId: session.user.id, deletedAt: null },
  });

  if (!customer) {
    const user = await prisma.user.findUnique({ where: { id: session.user.id } });
    if (!user) throw new Error("User profile not found");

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

  return { customerId: customer.id, storeId: actualStoreId, customer };
}

/**
 * Loads all checkout dependencies (cart, addresses, reward points, cashback, and public coupons).
 */
export async function getCheckoutDataAction(storeId?: string) {
  try {
    const { customerId, storeId: actualStoreId, customer } = await getAuthenticatedCustomerId(
      storeId || "cmsu2u68y0000r6yo5x12tu79"
    );

    const [cart, addresses, rewardAccount, cashbackAccount, coupons] = await Promise.all([
      CartService.getCart(actualStoreId, customerId),
      AddressService.getAddresses(customerId),
      LoyaltyService.getAccountByCustomerId(customerId, actualStoreId),
      CashbackService.getAccountByCustomerId(customerId),
      prisma.coupon.findMany({
        where: {
          storeId: actualStoreId,
          isActive: true,
          startDate: { lte: new Date() },
          endDate: { gte: new Date() },
        },
        take: 5,
        orderBy: { minPurchase: "asc" },
      }),
    ]);

    return {
      success: true,
      data: {
        customer: {
          id: customer.id,
          name: customer.name,
          phone: customer.phone,
          email: customer.email,
        },
        cart,
        addresses,
        rewardPoints: rewardAccount.pointsBalance,
        cashbackBalance: cashbackAccount.balance,
        availableCoupons: coupons.map((c) => ({
          code: c.code,
          type: c.type,
          value: Number(c.value),
          minPurchase: Number(c.minPurchase),
          maxDiscount: c.maxDiscount ? Number(c.maxDiscount) : null,
          description: `Save ${c.type === "PERCENTAGE" ? `${c.value}%` : `₹${c.value}`} on orders above ₹${c.minPurchase}`,
        })),
      },
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to load checkout information",
    };
  }
}

/**
 * Calculates authoritative checkout amounts with discounts, coupons, and wallet points.
 */
export async function calculateCheckoutAction(input: Omit<PortalCheckoutCalculationInput, "customerId">) {
  try {
    const { customerId, storeId: actualStoreId } = await getAuthenticatedCustomerId(
      input.storeId || "cmsu2u68y0000r6yo5x12tu79"
    );

    const calculation = await PortalCheckoutService.calculateCheckout({
      ...input,
      storeId: actualStoreId,
      customerId,
    });

    return {
      success: true,
      data: calculation,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Calculation failed",
    };
  }
}

/**
 * Atomic Order Creation Action.
 */
export async function createPortalOrderAction(input: Omit<PortalCreateOrderInput, "customerId">) {
  try {
    const { customerId, storeId: actualStoreId } = await getAuthenticatedCustomerId(
      input.storeId || "cmsu2u68y0000r6yo5x12tu79"
    );

    const order = await PortalCheckoutService.createPortalOrder({
      ...input,
      storeId: actualStoreId,
      customerId,
    });

    return {
      success: true,
      data: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        total: Number(order.total),
        status: order.status,
      },
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Order placement failed",
    };
  }
}

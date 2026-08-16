"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { CustomerPromotionsService } from "../services/customer-promotions.service";
import { prisma } from "@/lib/prisma";
import { resolveStoreId } from "@/lib/store-resolver";

async function getAuthenticatedCustomerId(storeId?: string) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    throw new Error("Authentication required to view personalized coupons");
  }

  const actualStoreId = await resolveStoreId(storeId || "cmsu2u68y0000r6yo5x12tu79");

  let customer = await prisma.customer.findFirst({
    where: { userId: session.user.id, deletedAt: null },
  });

  if (!customer) {
    const user = await prisma.user.findUnique({ where: { id: session.user.id } });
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

  return { customerId: customer.id, storeId: actualStoreId };
}

export async function getCustomerCouponsAction(storeId?: string) {
  try {
    const { customerId, storeId: actualStoreId } = await getAuthenticatedCustomerId(storeId);
    const coupons = await CustomerPromotionsService.getCustomerCoupons(customerId, actualStoreId);
    return {
      success: true,
      data: coupons,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to load coupons",
    };
  }
}

export async function getCustomerCombosAndOffersAction(storeId?: string) {
  try {
    const actualStoreId = await resolveStoreId(storeId || "cmsu2u68y0000r6yo5x12tu79");
    const data = await CustomerPromotionsService.getCustomerCombosAndOffers(actualStoreId);
    return {
      success: true,
      data,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to load combos and offers",
    };
  }
}

export async function validateCouponAction(code: string, subtotal: number, storeId?: string) {
  try {
    const { customerId, storeId: actualStoreId } = await getAuthenticatedCustomerId(storeId);
    const result = await CustomerPromotionsService.validateCoupon(
      customerId,
      actualStoreId,
      code,
      subtotal
    );
    return {
      success: true,
      data: result,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to validate coupon",
    };
  }
}

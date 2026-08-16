"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { CustomerRewardsService } from "../services/customer-rewards.service";
import { prisma } from "@/lib/prisma";
import { resolveStoreId } from "@/lib/store-resolver";

async function getAuthenticatedCustomerId(storeId?: string) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    throw new Error("Authentication required to view rewards & cashback");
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

export async function getCustomerRewardsDashboardAction(storeId?: string) {
  try {
    const { customerId, storeId: actualStoreId } = await getAuthenticatedCustomerId(storeId);
    const data = await CustomerRewardsService.getRewardsDashboardData(customerId, actualStoreId);
    return {
      success: true,
      data,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to load rewards dashboard",
    };
  }
}

export async function getCustomerCashbackDashboardAction() {
  try {
    const { customerId } = await getAuthenticatedCustomerId();
    const data = await CustomerRewardsService.getCashbackDashboardData(customerId);
    return {
      success: true,
      data,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to load cashback dashboard",
    };
  }
}

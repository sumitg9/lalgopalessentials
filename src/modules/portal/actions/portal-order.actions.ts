"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { PortalOrderService } from "../services/portal-order.service";
import { prisma } from "@/lib/prisma";
import { resolveStoreId } from "@/lib/store-resolver";
import { revalidatePath } from "next/cache";

async function getAuthenticatedCustomerId(storeId?: string) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    throw new Error("Authentication required to access customer orders");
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

export async function getCustomerOrdersAction(statusFilter?: string) {
  try {
    const { customerId } = await getAuthenticatedCustomerId();
    const orders = await PortalOrderService.getCustomerOrders(customerId, statusFilter);
    return {
      success: true,
      data: orders,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to load customer order history",
    };
  }
}

export async function getCustomerOrderDetailsAction(orderId: string) {
  try {
    const { customerId } = await getAuthenticatedCustomerId();
    const order = await PortalOrderService.getCustomerOrderById(customerId, orderId);
    return {
      success: true,
      data: order,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to load order details",
    };
  }
}

export async function reorderAction(orderId: string, storeId?: string) {
  try {
    const { customerId, storeId: actualStoreId } = await getAuthenticatedCustomerId(storeId);
    const result = await PortalOrderService.reorderItems(customerId, actualStoreId, orderId);
    revalidatePath("/cart");
    return {
      success: true,
      data: result,
      message: `Added ${result.addedCount} items to your shopping cart`,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to reorder items",
    };
  }
}

export async function cancelOrderAction(orderId: string, reason?: string) {
  try {
    const { customerId } = await getAuthenticatedCustomerId();
    const result = await PortalOrderService.cancelOrder(customerId, orderId, reason);
    revalidatePath("/account/orders");
    revalidatePath(`/account/orders/${orderId}`);
    return {
      success: true,
      data: result,
      message: "Order cancelled successfully",
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to cancel order",
    };
  }
}

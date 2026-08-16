"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { CartService } from "../services/cart.service";
import { prisma } from "@/lib/prisma";
import { resolveStoreId } from "@/lib/store-resolver";

async function getAuthenticatedCustomerId(storeId: string) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    throw new Error("Authentication required to access shopping cart");
  }

  const actualStoreId = await resolveStoreId(storeId);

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

/**
 * Server Action to fetch customer cart with live prices and stock.
 */
export async function getCustomerCartAction(storeId?: string) {
  try {
    const { customerId, storeId: actualStoreId } = await getAuthenticatedCustomerId(
      storeId || "cmsu2u68y0000r6yo5x12tu79"
    );
    const cart = await CartService.getCart(actualStoreId, customerId);
    return {
      success: true,
      data: cart,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to load shopping cart",
    };
  }
}

/**
 * Server Action to update quantity of an item in the cart.
 */
export async function updateCartItemQuantityAction(cartItemId: string, quantity: number, storeId?: string) {
  try {
    const { customerId, storeId: actualStoreId } = await getAuthenticatedCustomerId(
      storeId || "cmsu2u68y0000r6yo5x12tu79"
    );
    const updatedCart = await CartService.updateQuantity(actualStoreId, customerId, cartItemId, quantity);
    return {
      success: true,
      data: updatedCart,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to update quantity",
    };
  }
}

/**
 * Server Action to remove a single line item from the cart.
 */
export async function removeCartItemAction(cartItemId: string, storeId?: string) {
  try {
    const { customerId, storeId: actualStoreId } = await getAuthenticatedCustomerId(
      storeId || "cmsu2u68y0000r6yo5x12tu79"
    );
    const updatedCart = await CartService.removeItem(actualStoreId, customerId, cartItemId);
    return {
      success: true,
      data: updatedCart,
      message: "Item removed from your cart",
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to remove item",
    };
  }
}

/**
 * Server Action to clear the customer's cart.
 */
export async function clearCartAction(storeId?: string) {
  try {
    const { customerId, storeId: actualStoreId } = await getAuthenticatedCustomerId(
      storeId || "cmsu2u68y0000r6yo5x12tu79"
    );
    await CartService.clearCart(actualStoreId, customerId);
    const emptyCart = await CartService.getCart(actualStoreId, customerId);
    return {
      success: true,
      data: emptyCart,
      message: "Your shopping cart has been cleared",
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to clear cart",
    };
  }
}

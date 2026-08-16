"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { CustomerCatalogService } from "../services/customer-catalog.service";
import { CartService } from "../services/cart.service";
import { CustomerCatalogFilterParams } from "@/types/portal.types";
import { prisma } from "@/lib/prisma";
import { resolveStoreId } from "@/lib/store-resolver";

/**
 * Server Action to fetch paginated customer product catalog.
 */
export async function getCustomerProductsAction(params: CustomerCatalogFilterParams) {
  try {
    const result = await CustomerCatalogService.listProducts(params);
    return {
      success: true,
      data: result,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to fetch products",
    };
  }
}

/**
 * Server Action to add product item into customer cart.
 * Automatically resolves customer profile by session.user.id.
 */
export async function addToCartAction(productId: string, variantId: string | null = null, quantity: number = 1, storeId?: string) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return {
        success: false,
        error: "Please sign in to add items to your shopping cart",
        requiresAuth: true,
      };
    }

    const actualStoreId = await resolveStoreId(storeId || "cmsu2u68y0000r6yo5x12tu79");

    // Resolve or create Customer profile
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

    const updatedCart = await CartService.addItem(
      actualStoreId,
      customer.id,
      productId,
      variantId,
      quantity
    );

    return {
      success: true,
      data: updatedCart,
      message: "Added to your shopping cart",
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to add item to cart",
    };
  }
}

import { prisma } from "@/lib/prisma";
import { CartDto, CartItemDto } from "@/types/portal.types";
import { InventoryService } from "@/modules/inventory/services/inventory.service";
import { resolveStoreId } from "@/lib/store-resolver";

export class CartService {
  /**
   * Retrieves or creates a customer's shopping cart for a specific store.
   * Hydrates real-time pricing, stock availability, and images.
   */
  static async getCart(storeId: string, customerId: string): Promise<CartDto> {
    const actualStoreId = await resolveStoreId(storeId);

    let cart = await prisma.cart.findUnique({
      where: {
        storeId_customerId: {
          storeId: actualStoreId,
          customerId,
        },
      },
      include: {
        items: {
          include: {
            product: {
              include: {
                images: { where: { isPrimary: true }, take: 1 },
              },
            },
            variant: true,
          },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!cart) {
      cart = await prisma.cart.create({
        data: {
          storeId: actualStoreId,
          customerId,
        },
        include: {
          items: {
            include: {
              product: {
                include: {
                  images: { where: { isPrimary: true }, take: 1 },
                },
              },
              variant: true,
            },
          },
        },
      });
    }

    // Hydrate live inventory & authoritative prices for each item
    const itemDtos: CartItemDto[] = await Promise.all(
      cart.items.map(async (item) => {
        const stockInfo = await InventoryService.getProductStock(
          actualStoreId,
          item.productId,
          item.variantId || undefined
        );

        const isProductActive = item.product.isActive && item.product.deletedAt === null;
        const currentPrice = item.variant
          ? Number(item.variant.sellingPrice)
          : Number(item.product.sellingPrice);
        const currentMrp = item.variant ? Number(item.variant.mrp) : Number(item.product.mrp);
        const qty = Number(item.quantity);
        const lineTotal = Number((currentPrice * qty).toFixed(2));
        const availableStock = stockInfo.available;
        const isAvailable = isProductActive && (stockInfo.available >= qty || item.product.allowNegativeStock);

        return {
          id: item.id,
          productId: item.productId,
          productName: item.product.name,
          sku: item.variant ? item.variant.sku : item.product.sku,
          variantId: item.variantId,
          variantName: item.variant?.name,
          quantity: qty,
          unitPrice: currentPrice,
          mrp: currentMrp,
          lineTotal,
          imageUrl: item.product.images[0]?.url || null,
          availableStock,
          isAvailable,
        };
      })
    );

    const subtotal = Number(
      itemDtos.reduce((acc, curr) => acc + curr.lineTotal, 0).toFixed(2)
    );
    const totalQuantity = itemDtos.reduce((acc, curr) => acc + curr.quantity, 0);

    return {
      id: cart.id,
      storeId: cart.storeId,
      customerId: cart.customerId,
      items: itemDtos,
      itemCount: itemDtos.length,
      totalQuantity,
      subtotal,
      updatedAt: cart.updatedAt.toISOString(),
    };
  }

  /**
   * Adds an item to the customer's cart or increments existing quantity.
   */
  static async addItem(
    storeId: string,
    customerId: string,
    productId: string,
    variantId?: string | null,
    quantity: number = 1
  ): Promise<CartDto> {
    if (quantity <= 0) throw new Error("Quantity must be greater than zero");
    const actualStoreId = await resolveStoreId(storeId);

    // Validate product exists and is active
    const product = await prisma.product.findFirst({
      where: { id: productId, storeId: actualStoreId, deletedAt: null, isActive: true },
    });
    if (!product) throw new Error("Product not found or inactive");

    // Validate stock
    const stockInfo = await InventoryService.getProductStock(
      actualStoreId,
      productId,
      variantId || undefined
    );
    if (stockInfo.available < quantity && !product.allowNegativeStock) {
      throw new Error(`Insufficient inventory. Available: ${stockInfo.available}`);
    }

    // Ensure cart exists
    let cart = await prisma.cart.findUnique({
      where: { storeId_customerId: { storeId: actualStoreId, customerId } },
    });
    if (!cart) {
      cart = await prisma.cart.create({
        data: { storeId: actualStoreId, customerId },
      });
    }

    const existingItem = await prisma.cartItem.findFirst({
      where: {
        cartId: cart.id,
        productId,
        variantId: variantId || null,
      },
    });

    if (existingItem) {
      const newQty = Number(existingItem.quantity) + quantity;
      if (stockInfo.available < newQty && !product.allowNegativeStock) {
        throw new Error(`Cannot add more. Max available stock is ${stockInfo.available}`);
      }

      await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: { increment: quantity } },
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          productId,
          variantId: variantId || null,
          quantity,
        },
      });
    }

    return this.getCart(actualStoreId, customerId);
  }

  /**
   * Updates quantity of an item in the cart with ownership validation. If quantity is 0, removes the item.
   */
  static async updateQuantity(
    storeId: string,
    customerId: string,
    cartItemId: string,
    quantity: number
  ): Promise<CartDto> {
    const actualStoreId = await resolveStoreId(storeId);

    const cart = await prisma.cart.findUnique({
      where: { storeId_customerId: { storeId: actualStoreId, customerId } },
    });
    if (!cart) throw new Error("Cart not found");

    // Ownership check
    const item = await prisma.cartItem.findFirst({
      where: { id: cartItemId, cartId: cart.id },
      include: { product: true },
    });
    if (!item) throw new Error("Cart item not found or access denied");

    if (quantity <= 0) {
      await prisma.cartItem.delete({
        where: { id: cartItemId },
      });
    } else {
      // Stock check
      const stockInfo = await InventoryService.getProductStock(
        actualStoreId,
        item.productId,
        item.variantId || undefined
      );
      if (stockInfo.available < quantity && !item.product.allowNegativeStock) {
        throw new Error(`Only ${stockInfo.available} units available in stock`);
      }

      await prisma.cartItem.update({
        where: { id: cartItemId },
        data: { quantity },
      });
    }

    return this.getCart(actualStoreId, customerId);
  }

  /**
   * Removes a specific item from the cart with ownership validation.
   */
  static async removeItem(storeId: string, customerId: string, cartItemId: string): Promise<CartDto> {
    const actualStoreId = await resolveStoreId(storeId);

    const cart = await prisma.cart.findUnique({
      where: { storeId_customerId: { storeId: actualStoreId, customerId } },
    });
    if (!cart) throw new Error("Cart not found");

    // Ownership check
    await prisma.cartItem.deleteMany({
      where: { id: cartItemId, cartId: cart.id },
    });

    return this.getCart(actualStoreId, customerId);
  }

  /**
   * Clears all items in the customer's cart.
   */
  static async clearCart(storeId: string, customerId: string): Promise<void> {
    const actualStoreId = await resolveStoreId(storeId);
    const cart = await prisma.cart.findUnique({
      where: { storeId_customerId: { storeId: actualStoreId, customerId } },
    });

    if (cart) {
      await prisma.cartItem.deleteMany({
        where: { cartId: cart.id },
      });
    }
  }
}

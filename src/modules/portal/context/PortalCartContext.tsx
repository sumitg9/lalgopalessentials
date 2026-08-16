"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import { CartDto, CartItemDto } from "@/types/portal.types";
import {
  getCustomerCartAction,
  updateCartItemQuantityAction,
  removeCartItemAction,
} from "@/modules/portal/actions/cart.actions";
import { addToCartAction } from "@/modules/portal/actions/customer-catalog.actions";
import { CART_UPDATED_EVENT, emitCartUpdated, CartUpdatedDetail } from "@/lib/cart-events";

interface PortalCartContextType {
  cart: CartDto | null;
  isLoading: boolean;
  itemCount: number;
  totalQuantity: number;
  subtotal: number;
  getItemQuantity: (productId: string, variantId?: string | null) => number;
  getCartItem: (productId: string, variantId?: string | null) => CartItemDto | undefined;
  addToCart: (
    productId: string,
    variantId?: string | null,
    quantity?: number
  ) => Promise<{ success: boolean; error?: string; requiresAuth?: boolean }>;
  updateQuantity: (
    productId: string,
    variantId?: string | null,
    newQuantity?: number
  ) => Promise<{ success: boolean; error?: string; requiresAuth?: boolean }>;
  incrementQuantity: (
    productId: string,
    variantId?: string | null
  ) => Promise<{ success: boolean; error?: string; requiresAuth?: boolean }>;
  decrementQuantity: (
    productId: string,
    variantId?: string | null
  ) => Promise<{ success: boolean; error?: string; requiresAuth?: boolean }>;
  refreshCart: () => Promise<void>;
}

const PortalCartContext = React.createContext<PortalCartContextType | undefined>(undefined);

export function PortalCartProvider({ children }: { children: React.ReactNode }) {
  const { data: session } = useSession();
  const [cart, setCart] = React.useState<CartDto | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);

  const refreshCart = React.useCallback(async () => {
    if (!session?.user) {
      setCart(null);
      return;
    }

    try {
      const res = await getCustomerCartAction();
      if (res.success && res.data) {
        setCart(res.data);
      }
    } catch (_err) {
      // ignore
    }
  }, [session?.user]);

  React.useEffect(() => {
    refreshCart();

    const handleCartUpdated = (e: Event) => {
      const customEvent = e as CustomEvent<CartUpdatedDetail>;
      // If event came from another component or tab, reload authoritative cart
      refreshCart();
    };

    window.addEventListener(CART_UPDATED_EVENT, handleCartUpdated);
    const handleFocus = () => refreshCart();
    window.addEventListener("focus", handleFocus);

    return () => {
      window.removeEventListener(CART_UPDATED_EVENT, handleCartUpdated);
      window.removeEventListener("focus", handleFocus);
    };
  }, [refreshCart]);

  const getItemQuantity = React.useCallback(
    (productId: string, variantId?: string | null): number => {
      if (!cart || !cart.items) return 0;
      const item = cart.items.find((i) => {
        const matchesProduct = i.productId === productId;
        if (!matchesProduct) return false;
        if (variantId) return i.variantId === variantId;
        return !i.variantId || i.variantId === null;
      });
      return item ? item.quantity : 0;
    },
    [cart]
  );

  const getCartItem = React.useCallback(
    (productId: string, variantId?: string | null): CartItemDto | undefined => {
      if (!cart || !cart.items) return undefined;
      return cart.items.find((i) => {
        const matchesProduct = i.productId === productId;
        if (!matchesProduct) return false;
        if (variantId) return i.variantId === variantId;
        return !i.variantId || i.variantId === null;
      });
    },
    [cart]
  );

  const addToCart = React.useCallback(
    async (
      productId: string,
      variantId?: string | null,
      quantity: number = 1
    ): Promise<{ success: boolean; error?: string; requiresAuth?: boolean }> => {
      setIsLoading(true);
      try {
        const res = await addToCartAction(productId, variantId, quantity);
        if (res.success && res.data) {
          setCart(res.data);
          emitCartUpdated(res.data.itemCount);
          return { success: true };
        }
        if (res.requiresAuth) {
          return { success: false, requiresAuth: true, error: res.error };
        }
        return { success: false, error: res.error || "Failed to add item" };
      } catch (err: any) {
        return { success: false, error: err.message || "Failed to add item" };
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const updateQuantity = React.useCallback(
    async (
      productId: string,
      variantId?: string | null,
      newQuantity: number = 1
    ): Promise<{ success: boolean; error?: string; requiresAuth?: boolean }> => {
      const existingItem = getCartItem(productId, variantId);

      setIsLoading(true);
      try {
        if (newQuantity <= 0) {
          if (existingItem) {
            const res = await removeCartItemAction(existingItem.id);
            if (res.success && res.data) {
              setCart(res.data);
              emitCartUpdated(res.data.itemCount);
              return { success: true };
            }
            return { success: false, error: res.error || "Failed to remove item" };
          }
          return { success: true };
        }

        if (existingItem) {
          const res = await updateCartItemQuantityAction(existingItem.id, newQuantity);
          if (res.success && res.data) {
            setCart(res.data);
            emitCartUpdated(res.data.itemCount);
            return { success: true };
          }
          return { success: false, error: res.error || "Failed to update quantity" };
        } else {
          // If not in cart yet, add it with newQuantity
          const res = await addToCartAction(productId, variantId, newQuantity);
          if (res.success && res.data) {
            setCart(res.data);
            emitCartUpdated(res.data.itemCount);
            return { success: true };
          }
          if (res.requiresAuth) {
            return { success: false, requiresAuth: true, error: res.error };
          }
          return { success: false, error: res.error || "Failed to add item" };
        }
      } catch (err: any) {
        return { success: false, error: err.message || "Failed to update quantity" };
      } finally {
        setIsLoading(false);
      }
    },
    [getCartItem]
  );

  const incrementQuantity = React.useCallback(
    async (
      productId: string,
      variantId?: string | null
    ): Promise<{ success: boolean; error?: string; requiresAuth?: boolean }> => {
      const currentQty = getItemQuantity(productId, variantId);
      if (currentQty === 0) {
        return addToCart(productId, variantId, 1);
      }
      return updateQuantity(productId, variantId, currentQty + 1);
    },
    [getItemQuantity, addToCart, updateQuantity]
  );

  const decrementQuantity = React.useCallback(
    async (
      productId: string,
      variantId?: string | null
    ): Promise<{ success: boolean; error?: string; requiresAuth?: boolean }> => {
      const currentQty = getItemQuantity(productId, variantId);
      if (currentQty <= 1) {
        return updateQuantity(productId, variantId, 0);
      }
      return updateQuantity(productId, variantId, currentQty - 1);
    },
    [getItemQuantity, updateQuantity]
  );

  const value = React.useMemo(
    () => ({
      cart,
      isLoading,
      itemCount: cart?.itemCount || 0,
      totalQuantity: cart?.totalQuantity || 0,
      subtotal: cart?.subtotal || 0,
      getItemQuantity,
      getCartItem,
      addToCart,
      updateQuantity,
      incrementQuantity,
      decrementQuantity,
      refreshCart,
    }),
    [
      cart,
      isLoading,
      getItemQuantity,
      getCartItem,
      addToCart,
      updateQuantity,
      incrementQuantity,
      decrementQuantity,
      refreshCart,
    ]
  );

  return <PortalCartContext.Provider value={value}>{children}</PortalCartContext.Provider>;
}

export function usePortalCart() {
  const context = React.useContext(PortalCartContext);
  if (!context) {
    throw new Error("usePortalCart must be used within a PortalCartProvider");
  }
  return context;
}

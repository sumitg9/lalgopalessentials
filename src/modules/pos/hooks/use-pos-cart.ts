"use client";

import * as React from "react";
import { POSCartItem, POSCartTotals } from "@/types/pos.types";
import { calculateCartTotals } from "../utils/pos-calculator";

export function usePOSCart(
  storeId: string = "store_delhi_01",
  cashierId: string = "usr_admin",
  options: { enableGst?: boolean; enableRoundOff?: boolean } = {}
) {
  const [items, setItems] = React.useState<POSCartItem[]>([]);
  const [cartDiscount, setCartDiscount] = React.useState<number>(0);
  const [customerId, setCustomerId] = React.useState<string | null>(null);
  const [customerName, setCustomerName] = React.useState<string>("Walk-in Customer");
  const [heldCarts, setHeldCarts] = React.useState<{ id: string; customerName: string; itemCount: number; total: number; timestamp: string; items: POSCartItem[] }[]>([]);

  const enableGst = options.enableGst !== false;
  const enableRoundOff = options.enableRoundOff !== false;

  // Add Item or Increment Quantity if duplicate SKU scanned
  const addItem = React.useCallback((newItem: Omit<POSCartItem, "quantity" | "lineDiscount" | "lineTax" | "lineTotal">, qty: number = 1) => {
    setItems((prev) => {
      const existingIdx = prev.findIndex(
        (i) => i.productId === newItem.productId && (newItem.variantId ? i.variantId === newItem.variantId : true)
      );

      if (existingIdx >= 0) {
        // Increment quantity on existing item row
        const copy = [...prev];
        const currentQty = copy[existingIdx].quantity;
        const newQty = currentQty + qty;

        // Check stock availability only if allowNegativeStock is strictly false and stock is defined
        if (newItem.allowNegativeStock === false && newItem.availableStock !== undefined && newQty > newItem.availableStock) {
          alert(`Cannot add ${qty} units. Maximum available stock for "${newItem.productName}" is ${newItem.availableStock}.`);
          return prev;
        }

        copy[existingIdx] = { ...copy[existingIdx], quantity: newQty };
        return copy;
      }

      // Check stock availability for new item only if allowNegativeStock is strictly false and stock is defined
      if (newItem.allowNegativeStock === false && newItem.availableStock !== undefined && qty > newItem.availableStock) {
        alert(`Cannot add item. Available stock for "${newItem.productName}" is ${newItem.availableStock}.`);
        return prev;
      }

      return [
        ...prev,
        {
          ...newItem,
          quantity: qty,
          lineDiscount: 0,
          lineTax: 0,
          lineTotal: 0,
        },
      ];
    });
  }, []);

  const updateQuantity = React.useCallback((productId: string, variantId: string | null | undefined, newQty: number) => {
    if (newQty <= 0) {
      removeItem(productId, variantId);
      return;
    }

    setItems((prev) => {
      return prev.map((item) => {
        if (item.productId === productId && item.variantId === variantId) {
          if (newQty > item.availableStock && !item.allowNegativeStock) {
            alert(`Stock limit reached. Maximum available stock for "${item.productName}" is ${item.availableStock}.`);
            return item;
          }
          return { ...item, quantity: newQty };
        }
        return item;
      });
    });
  }, []);

  const updateLineDiscount = React.useCallback((productId: string, variantId: string | null | undefined, discount: number) => {
    setItems((prev) =>
      prev.map((item) => (item.productId === productId && item.variantId === variantId ? { ...item, lineDiscount: Math.max(0, discount) } : item))
    );
  }, []);

  const removeItem = React.useCallback((productId: string, variantId: string | null | undefined) => {
    setItems((prev) => prev.filter((item) => !(item.productId === productId && item.variantId === variantId)));
  }, []);

  const [couponCode, setCouponCode] = React.useState<string>("");
  const [couponDiscount, setCouponDiscount] = React.useState<number>(0);
  const [appliedCouponMessage, setAppliedCouponMessage] = React.useState<string | null>(null);

  const clearCart = React.useCallback(() => {
    setItems([]);
    setCartDiscount(0);
    setCouponCode("");
    setCouponDiscount(0);
    setAppliedCouponMessage(null);
    setCustomerId(null);
    setCustomerName("Walk-in Customer");
  }, []);

  const holdCurrentCart = React.useCallback(() => {
    if (items.length === 0) return;
    const currentTotals = calculateCartTotals(items, cartDiscount, enableGst, enableRoundOff);
    const newHold = {
      id: `HOLD-${Date.now()}`,
      customerName,
      itemCount: items.length,
      total: currentTotals.grandTotal,
      timestamp: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
      items: [...items],
    };
    setHeldCarts((prev) => [newHold, ...prev]);
    clearCart();
  }, [items, cartDiscount, customerName, enableGst, enableRoundOff, clearCart]);

  const resumeHeldCart = React.useCallback((holdId: string) => {
    const target = heldCarts.find((h) => h.id === holdId);
    if (!target) return;
    setItems(target.items);
    setCustomerName(target.customerName);
    setHeldCarts((prev) => prev.filter((h) => h.id !== holdId));
  }, [heldCarts]);

  const totals: POSCartTotals = React.useMemo(
    () => calculateCartTotals(items, cartDiscount, enableGst, enableRoundOff),
    [items, cartDiscount, enableGst, enableRoundOff]
  );

  return {
    items,
    cartDiscount,
    couponCode,
    couponDiscount,
    appliedCouponMessage,
    customerId,
    customerName,
    heldCarts,
    totals,
    addItem,
    updateQuantity,
    updateLineDiscount,
    removeItem,
    setCartDiscount,
    setCouponCode,
    setCouponDiscount,
    setAppliedCouponMessage,
    setCustomerId,
    setCustomerName,
    clearCart,
    holdCurrentCart,
    resumeHeldCart,
  };
}

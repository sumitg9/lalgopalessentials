"use client";

import * as React from "react";
import { POSCartItem, POSCartTotals } from "@/types/pos.types";
import { calculateCartTotals } from "../utils/pos-calculator";

export interface POSActiveCartBackup {
  items: POSCartItem[];
  cartDiscount: number;
  customerId: string | null;
  customerName: string;
  couponCode: string;
  couponDiscount: number;
  savedAt: string;
}

export function usePOSCart(
  storeId: string = "store_delhi_01",
  cashierId: string = "usr_admin",
  options: { enableGst?: boolean; enableRoundOff?: boolean } = {}
) {
  const CART_STORAGE_KEY = `LALGOPAL_POS_CART_${storeId}`;
  const HELD_STORAGE_KEY = `LALGOPAL_POS_HELD_${storeId}`;

  const [items, setItems] = React.useState<POSCartItem[]>([]);
  const [cartDiscount, setCartDiscount] = React.useState<number>(0);
  const [customerId, setCustomerId] = React.useState<string | null>(null);
  const [customerName, setCustomerName] = React.useState<string>("Walk-in Customer");
  const [couponCode, setCouponCode] = React.useState<string>("" );
  const [couponDiscount, setCouponDiscount] = React.useState<number>(0);
  const [appliedCouponMessage, setAppliedCouponMessage] = React.useState<string | null>(null);
  const [heldCarts, setHeldCarts] = React.useState<{ id: string; customerName: string; itemCount: number; total: number; timestamp: string; items: POSCartItem[] }[]>([]);
  const [isHydrated, setIsHydrated] = React.useState(false);
  const [lastAutoSavedAt, setLastAutoSavedAt] = React.useState<string | null>(null);

  const enableGst = options.enableGst !== false;
  const enableRoundOff = options.enableRoundOff !== false;

  // 1. Initial Hydration from Local Storage
  React.useEffect(() => {
    try {
      if (typeof window !== "undefined") {
        const savedActive = localStorage.getItem(CART_STORAGE_KEY);
        if (savedActive) {
          const parsed: POSActiveCartBackup = JSON.parse(savedActive);
          if (parsed && Array.isArray(parsed.items) && parsed.items.length > 0) {
            setItems(parsed.items);
            setCartDiscount(parsed.cartDiscount || 0);
            setCustomerId(parsed.customerId || null);
            setCustomerName(parsed.customerName || "Walk-in Customer");
            setCouponCode(parsed.couponCode || "");
            setCouponDiscount(parsed.couponDiscount || 0);
            setLastAutoSavedAt(parsed.savedAt || new Date().toLocaleTimeString("en-IN"));
          }
        }

        const savedHeld = localStorage.getItem(HELD_STORAGE_KEY);
        if (savedHeld) {
          const parsedHeld = JSON.parse(savedHeld);
          if (Array.isArray(parsedHeld)) {
            setHeldCarts(parsedHeld);
          }
        }
      }
    } catch (_err) {
      // Storage read error gracefully ignored
    } finally {
      setIsHydrated(true);
    }
  }, [CART_STORAGE_KEY, HELD_STORAGE_KEY]);

  // 2. Automatic Real-Time Persistence whenever Cart Items or State Changes
  React.useEffect(() => {
    if (!isHydrated) return;

    try {
      if (typeof window !== "undefined") {
        if (items.length > 0 || cartDiscount > 0 || customerId !== null) {
          const nowStr = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
          const backupData: POSActiveCartBackup = {
            items,
            cartDiscount,
            customerId,
            customerName,
            couponCode,
            couponDiscount,
            savedAt: nowStr,
          };
          localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(backupData));
          setLastAutoSavedAt(nowStr);
        } else {
          localStorage.removeItem(CART_STORAGE_KEY);
          setLastAutoSavedAt(null);
        }
      }
    } catch (_err) {
      // Storage write error ignored
    }
  }, [items, cartDiscount, customerId, customerName, couponCode, couponDiscount, isHydrated, CART_STORAGE_KEY]);

  // 3. Persist Held Carts
  React.useEffect(() => {
    if (!isHydrated) return;
    try {
      if (typeof window !== "undefined") {
        localStorage.setItem(HELD_STORAGE_KEY, JSON.stringify(heldCarts));
      }
    } catch (_err) {}
  }, [heldCarts, isHydrated, HELD_STORAGE_KEY]);

  // Add Item or Increment Quantity if duplicate SKU scanned
  const addItem = React.useCallback((newItem: Omit<POSCartItem, "quantity" | "lineDiscount" | "lineTax" | "lineTotal">, qty: number = 1) => {
    setItems((prev) => {
      const existingIdx = prev.findIndex(
        (i) => i.productId === newItem.productId && (newItem.variantId ? i.variantId === newItem.variantId : true)
      );

      if (existingIdx >= 0) {
        const copy = [...prev];
        const currentQty = copy[existingIdx].quantity;
        const newQty = currentQty + qty;

        if (newItem.allowNegativeStock === false && newItem.availableStock !== undefined && newQty > newItem.availableStock) {
          alert(`Cannot add ${qty} units. Maximum available stock for "${newItem.productName}" is ${newItem.availableStock}.`);
          return prev;
        }

        copy[existingIdx] = { ...copy[existingIdx], quantity: newQty };
        return copy;
      }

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

  const clearCart = React.useCallback(() => {
    setItems([]);
    setCartDiscount(0);
    setCouponCode("");
    setCouponDiscount(0);
    setAppliedCouponMessage(null);
    setCustomerId(null);
    setCustomerName("Walk-in Customer");
    try {
      if (typeof window !== "undefined") {
        localStorage.removeItem(CART_STORAGE_KEY);
      }
    } catch (_err) {}
    setLastAutoSavedAt(null);
  }, [CART_STORAGE_KEY]);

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
    lastAutoSavedAt,
    isHydrated,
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

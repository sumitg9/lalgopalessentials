"use client";

import * as React from "react";
import Link from "next/link";
import { ShoppingBag, ArrowLeft, Trash2, Loader2, Sparkles, AlertCircle } from "lucide-react";
import { CartDto } from "@/types/portal.types";
import {
  getCustomerCartAction,
  updateCartItemQuantityAction,
  removeCartItemAction,
  clearCartAction,
} from "@/modules/portal/actions/cart.actions";
import { CartItemList } from "@/modules/portal/components/CartItemList";
import { CartSummaryBox } from "@/modules/portal/components/CartSummaryBox";
import { CustomerPortalHeader } from "@/modules/portal/components/CustomerPortalHeader";
import { emitCartUpdated } from "@/lib/cart-events";
import { Button } from "@/components/ui/button";

export default function CartPage() {
  const [cart, setCart] = React.useState<CartDto | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [updatingItemId, setUpdatingItemId] = React.useState<string | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [isClearing, setIsClearing] = React.useState(false);

  const loadCart = React.useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await getCustomerCartAction();
      if (res.success && res.data) {
        setCart(res.data);
      } else {
        setErrorMessage(res.error || "Failed to load shopping cart");
      }
    } catch (err) {
      console.error("Cart load failed:", err);
      setErrorMessage("An unexpected error occurred");
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadCart();
  }, [loadCart]);

  const handleUpdateQuantity = async (itemId: string, quantity: number) => {
    setUpdatingItemId(itemId);
    try {
      const res = await updateCartItemQuantityAction(itemId, quantity);
      if (res.success && res.data) {
        setCart(res.data);
        emitCartUpdated(res.data.itemCount);
      } else {
        setErrorMessage(res.error || "Failed to update item quantity");
      }
    } catch (_err) {
      setErrorMessage("Unable to modify quantity");
    } finally {
      setUpdatingItemId(null);
    }
  };

  const handleRemoveItem = async (itemId: string) => {
    setUpdatingItemId(itemId);
    try {
      const res = await removeCartItemAction(itemId);
      if (res.success && res.data) {
        setCart(res.data);
        emitCartUpdated(res.data.itemCount);
      } else {
        setErrorMessage(res.error || "Failed to remove item");
      }
    } catch (_err) {
      setErrorMessage("Unable to remove item");
    } finally {
      setUpdatingItemId(null);
    }
  };

  const handleClearCart = async () => {
    if (!confirm("Are you sure you want to clear your shopping cart?")) return;
    setIsClearing(true);
    try {
      const res = await clearCartAction();
      if (res.success && res.data) {
        setCart(res.data);
        emitCartUpdated(0);
      }
    } catch (_err) {
      // Ignored
    } finally {
      setIsClearing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-20 text-center text-slate-800">
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-emerald-600 mb-3" />
        <p className="text-xs font-semibold text-slate-500">Loading your shopping cart...</p>
      </div>
    );
  }

  const isEmpty = !cart || cart.items.length === 0;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col pb-16">
      <CustomerPortalHeader />

      <main className="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-6 space-y-6 flex-1">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Link
                href="/shop"
                className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Continue Shopping
              </Link>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
            Shopping Cart ({cart?.totalQuantity || 0} items)
          </h1>
        </div>

        {!isEmpty && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleClearCart}
            disabled={isClearing}
            className="text-slate-500 hover:text-rose-600 hover:bg-rose-50 text-xs gap-1.5 h-9 rounded-xl"
          >
            <Trash2 className="h-4 w-4" />
            <span>{isClearing ? "Clearing..." : "Clear Cart"}</span>
          </Button>
        )}
      </div>

      {errorMessage && (
        <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-3.5 text-xs text-rose-700 border border-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {isEmpty ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-16 text-center text-slate-900 shadow-xs">
          <ShoppingBag className="mx-auto h-16 w-16 text-slate-400 mb-4" />
          <h3 className="text-lg font-bold text-slate-800">Your Shopping Cart is Empty</h3>
          <p className="text-xs text-slate-500 mt-1.5 max-w-sm mx-auto">
            Looks like you haven&apos;t added any groceries or daily essentials to your cart yet.
          </p>
          <Link href="/shop" className="inline-block mt-6">
            <Button variant="emerald" className="gap-2 font-bold text-xs h-11 px-6 shadow-sm text-white">
              <ShoppingBag className="h-4 w-4" /> Explore Fresh Catalog
            </Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Cart Items List (8 cols) */}
          <div className="lg:col-span-8 space-y-4">
            <CartItemList
              items={cart.items}
              onUpdateQuantity={handleUpdateQuantity}
              onRemoveItem={handleRemoveItem}
              updatingItemId={updatingItemId}
            />
          </div>

          {/* Right Column: Order Summary (4 cols) */}
          <div className="lg:col-span-4">
            <CartSummaryBox cart={cart} />
          </div>
        </div>
      )}
      </main>
    </div>
  );
}

"use client";

import * as React from "react";
import Link from "next/link";
import { ShoppingBag, Plus, Minus, Check, Loader2 } from "lucide-react";
import { CustomerCatalogProductDto } from "@/types/portal.types";
import { Button } from "@/components/ui/button";
import { usePortalCart } from "../context/PortalCartContext";
import { useRouter } from "next/navigation";

interface MobileStickyPurchaseBarProps {
  product: CustomerCatalogProductDto;
}

export function MobileStickyPurchaseBar({ product }: MobileStickyPurchaseBarProps) {
  const router = useRouter();
  const { getItemQuantity, addToCart, incrementQuantity, decrementQuantity } = usePortalCart();
  const [isUpdating, setIsUpdating] = React.useState(false);

  const inCartQuantity = getItemQuantity(product.id, null);

  const handleAddToCart = async () => {
    if (!product.isAvailable || isUpdating) return;
    setIsUpdating(true);
    try {
      const res = await addToCart(product.id, null, 1);
      if (res.requiresAuth) {
        router.push(`/login?callbackUrl=/shop/${product.slug}`);
      }
    } catch (_err) {
      // Ignored
    } finally {
      setIsUpdating(false);
    }
  };

  const handleIncrement = async () => {
    if (!product.isAvailable || isUpdating) return;
    setIsUpdating(true);
    try {
      const res = await incrementQuantity(product.id, null);
      if (res.requiresAuth) {
        router.push(`/login?callbackUrl=/shop/${product.slug}`);
      }
    } catch (_err) {
      // Ignored
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDecrement = async () => {
    if (isUpdating) return;
    setIsUpdating(true);
    try {
      await decrementQuantity(product.id, null);
    } catch (_err) {
      // Ignored
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-xl border-t border-slate-200 p-3 flex items-center justify-between gap-3 shadow-2xl text-slate-900">
      <div className="space-y-0.5">
        <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider">Price</span>
        <div className="flex items-baseline gap-1.5">
          <span className="text-lg font-black text-slate-900">₹{product.sellingPrice.toFixed(2)}</span>
          {product.mrp > product.sellingPrice && (
            <span className="text-xs text-slate-400 line-through">₹{product.mrp.toFixed(2)}</span>
          )}
        </div>
      </div>

      {inCartQuantity > 0 ? (
        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-xl bg-emerald-50 border border-emerald-300 p-1">
            <button
              type="button"
              onClick={handleDecrement}
              disabled={isUpdating}
              className="h-8 w-8 rounded-lg bg-white border border-emerald-200 flex items-center justify-center text-emerald-800 disabled:opacity-40"
              aria-label="Decrease quantity"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="w-8 text-center font-black text-sm text-emerald-900">{inCartQuantity}</span>
            <button
              type="button"
              onClick={handleIncrement}
              disabled={isUpdating || !product.isAvailable}
              className="h-8 w-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white disabled:opacity-40"
              aria-label="Increase quantity"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <Link href="/cart">
            <Button
              type="button"
              variant="outline"
              className="h-10 rounded-xl text-xs font-bold border-slate-300 bg-white text-slate-800 px-3 shadow-xs"
            >
              Cart
            </Button>
          </Link>
        </div>
      ) : (
        <Button
          type="button"
          onClick={handleAddToCart}
          disabled={!product.isAvailable || isUpdating}
          variant="emerald"
          className="flex-1 h-11 rounded-xl text-xs font-bold gap-1.5 shadow-xs text-white bg-emerald-600 hover:bg-emerald-700"
        >
          {isUpdating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Adding...</span>
            </>
          ) : product.isAvailable ? (
            <>
              <ShoppingBag className="h-4 w-4" />
              <span>Add to Cart</span>
            </>
          ) : (
            <span>Out of Stock</span>
          )}
        </Button>
      )}
    </div>
  );
}

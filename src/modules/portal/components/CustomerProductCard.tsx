"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ShoppingBag, Plus, Minus, Check, AlertCircle, Sparkles, Tag, Loader2 } from "lucide-react";
import { CustomerCatalogProductDto } from "@/types/portal.types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { usePortalCart } from "../context/PortalCartContext";
import { useRouter } from "next/navigation";

interface CustomerProductCardProps {
  product: CustomerCatalogProductDto;
  onAddToCartSuccess?: () => void;
}

export function CustomerProductCard({ product, onAddToCartSuccess }: CustomerProductCardProps) {
  const router = useRouter();
  const {
    getItemQuantity,
    addToCart,
    incrementQuantity,
    decrementQuantity,
  } = usePortalCart();

  const [selectedVariantId, setSelectedVariantId] = React.useState<string | null>(
    product.variants.length > 0 ? product.variants[0].id : null
  );
  const [initialQty, setInitialQty] = React.useState(1);
  const [isUpdating, setIsUpdating] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  // Active pricing based on variant or base product
  const activeVariant = product.variants.find((v) => v.id === selectedVariantId);
  const sellingPrice = activeVariant ? activeVariant.sellingPrice : product.sellingPrice;
  const mrp = activeVariant ? activeVariant.mrp : product.mrp;
  const discountPercentage = activeVariant ? activeVariant.discountPercentage : product.discountPercentage;
  const isAvailable = activeVariant ? activeVariant.isAvailable : product.isAvailable;
  const availability = activeVariant ? activeVariant.availability : product.availability;

  // Real-time authoritative quantity of this product/variant in customer's cart
  const inCartQuantity = getItemQuantity(product.id, selectedVariantId);

  const handleInitialAddToCart = async () => {
    if (!isAvailable || isUpdating) return;
    setIsUpdating(true);
    setErrorMsg(null);

    try {
      const res = await addToCart(product.id, selectedVariantId, initialQty);
      if (res.success) {
        if (onAddToCartSuccess) onAddToCartSuccess();
      } else if (res.requiresAuth) {
        router.push("/login?callbackUrl=/shop");
      } else {
        setErrorMsg(res.error || "Failed to add item");
      }
    } catch (_err) {
      setErrorMsg("An unexpected error occurred");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleIncrement = async () => {
    if (!isAvailable || isUpdating) return;
    setIsUpdating(true);
    setErrorMsg(null);

    try {
      const res = await incrementQuantity(product.id, selectedVariantId);
      if (res.success) {
        if (onAddToCartSuccess) onAddToCartSuccess();
      } else if (res.requiresAuth) {
        router.push("/login?callbackUrl=/shop");
      } else {
        setErrorMsg(res.error || "Failed to increase quantity");
      }
    } catch (_err) {
      setErrorMsg("An unexpected error occurred");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDecrement = async () => {
    if (isUpdating) return;
    setIsUpdating(true);
    setErrorMsg(null);

    try {
      const res = await decrementQuantity(product.id, selectedVariantId);
      if (!res.success && res.error) {
        setErrorMsg(res.error);
      }
    } catch (_err) {
      setErrorMsg("An unexpected error occurred");
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <Card className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white text-slate-900 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500 hover:shadow-md">
      <div>
        {/* Top Badges: Discount & Stock */}
        <div className="relative aspect-square w-full overflow-hidden bg-slate-50 p-4">
          {discountPercentage > 0 && (
            <div className="absolute left-3 top-3 z-10 flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow-xs">
              <Tag className="h-3 w-3" />
              <span>{discountPercentage}% OFF</span>
            </div>
          )}

          {/* Availability Badge */}
          <div className="absolute right-3 top-3 z-10">
            {availability === "IN_STOCK" && (
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                In Stock
              </span>
            )}
            {availability === "LOW_STOCK" && (
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700 border border-amber-200 animate-pulse">
                Few Left
              </span>
            )}
            {availability === "OUT_OF_STOCK" && (
              <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-600 border border-rose-200">
                Out of Stock
              </span>
            )}
          </div>

          {/* Product Image / Placeholder */}
          <Link
            href={`/shop/${product.slug || product.id}`}
            className="flex h-full w-full items-center justify-center transition-transform duration-500 group-hover:scale-105"
          >
            {product.primaryImage ? (
              <img
                src={product.primaryImage}
                alt={product.name}
                className="max-h-full max-w-full object-contain mix-blend-multiply drop-shadow-xs"
                loading="lazy"
              />
            ) : (
              <div className="flex flex-col items-center justify-center text-slate-300">
                <ShoppingBag className="h-16 w-16" />
                <span className="text-[10px] uppercase font-bold tracking-wider mt-1 text-slate-400">Essential</span>
              </div>
            )}
          </Link>
        </div>

        {/* Product Details */}
        <CardContent className="p-4 space-y-2">
          {/* Category & Brand Pills */}
          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            {product.brand && (
              <span className="font-semibold text-emerald-700 truncate max-w-[120px]">
                {product.brand.name}
              </span>
            )}
            {product.brand && product.category && <span>•</span>}
            {product.category && (
              <span className="truncate max-w-[120px] text-slate-500">{product.category.name}</span>
            )}
          </div>

          {/* Product Title */}
          <Link href={`/shop/${product.slug || product.id}`} className="block">
            <h3 className="line-clamp-2 text-sm font-bold text-slate-900 group-hover:text-emerald-700 transition-colors leading-snug">
              {product.name}
            </h3>
          </Link>

          {/* Variants Selector Chips if multiple exist */}
          {product.hasVariants && product.variants.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {product.variants.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelectedVariantId(v.id)}
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition-all ${
                    selectedVariantId === v.id
                      ? "bg-emerald-600 border-emerald-600 text-white shadow-xs"
                      : "bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {v.name}
                </button>
              ))}
            </div>
          )}

          {/* Price Tag & MRP */}
          <div className="flex items-baseline gap-2 pt-1">
            <span className="text-lg font-black text-slate-900">₹{sellingPrice.toFixed(2)}</span>
            {mrp > sellingPrice && (
              <span className="text-xs text-slate-400 line-through">₹{mrp.toFixed(2)}</span>
            )}
            <span className="text-[10px] text-slate-500 font-medium ml-auto">
              per {product.unitName}
            </span>
          </div>

          {errorMsg && (
            <p className="text-[11px] font-medium text-rose-600 flex items-center gap-1 animate-in fade-in">
              <AlertCircle className="h-3 w-3 shrink-0" />
              <span>{errorMsg}</span>
            </p>
          )}
        </CardContent>
      </div>

      {/* Interactive Cart Action Footer */}
      <div className="p-4 pt-0">
        {inCartQuantity > 0 ? (
          /* Active Cart Stepper: Immediate real-time cart quantity update */
          <div className="flex items-center justify-between rounded-xl bg-emerald-50 border border-emerald-300 p-1 shadow-xs">
            <button
              type="button"
              onClick={handleDecrement}
              disabled={isUpdating}
              className="h-8 w-8 rounded-lg bg-white border border-emerald-200 flex items-center justify-center text-emerald-800 hover:bg-emerald-100 disabled:opacity-40 transition-colors shadow-xs"
              title="Decrease quantity in cart"
              aria-label="Decrease quantity"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>

            <div className="flex flex-col items-center px-2">
              <span className="font-black text-sm text-emerald-900 leading-tight">
                {inCartQuantity}
              </span>
              <span className="text-[9px] font-bold text-emerald-700 uppercase tracking-tighter">
                in cart
              </span>
            </div>

            <button
              type="button"
              onClick={handleIncrement}
              disabled={isUpdating || !isAvailable}
              className="h-8 w-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white hover:bg-emerald-700 disabled:opacity-40 transition-colors shadow-xs"
              title="Increase quantity in cart"
              aria-label="Increase quantity"
            >
              {isUpdating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        ) : (
          /* Not in Cart Yet: Initial selector + Add to Cart */
          <div className="flex items-center gap-2">
            {/* Quantity selector */}
            <div className="flex items-center rounded-xl bg-slate-100 border border-slate-200 p-0.5">
              <button
                type="button"
                onClick={() => setInitialQty(Math.max(1, initialQty - 1))}
                disabled={!isAvailable || initialQty <= 1 || isUpdating}
                className="h-7 w-7 rounded-lg flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-200 disabled:opacity-30 transition-colors"
                aria-label="Decrease initial quantity"
              >
                <Minus className="h-3 w-3" />
              </button>
              <span className="w-7 text-center font-bold text-xs text-slate-800">{initialQty}</span>
              <button
                type="button"
                onClick={() => setInitialQty(initialQty + 1)}
                disabled={!isAvailable || initialQty >= 20 || isUpdating}
                className="h-7 w-7 rounded-lg flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-200 disabled:opacity-30 transition-colors"
                aria-label="Increase initial quantity"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>

            {/* Add to Cart Button */}
            <Button
              type="button"
              onClick={handleInitialAddToCart}
              disabled={!isAvailable || isUpdating}
              variant="emerald"
              className="flex-1 h-9 rounded-xl text-xs font-bold gap-1.5 shadow-xs transition-all text-white bg-emerald-600 hover:bg-emerald-700"
            >
              {isUpdating ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Adding...</span>
                </>
              ) : isAvailable ? (
                <>
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span>Add to Cart</span>
                </>
              ) : (
                <span>Out of Stock</span>
              )}
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}

"use client";

import * as React from "react";
import Link from "next/link";
import {
  ShoppingBag,
  Plus,
  Minus,
  Check,
  AlertCircle,
  Share2,
  MapPin,
  Truck,
  ShieldCheck,
  Sparkles,
  Tag,
  Copy,
} from "lucide-react";
import { CustomerCatalogProductDto } from "@/types/portal.types";
import { Button } from "@/components/ui/button";
import { addToCartAction } from "../actions/customer-catalog.actions";
import { usePortalCart } from "../context/PortalCartContext";
import { useRouter } from "next/navigation";

interface ProductPurchaseBoxProps {
  product: CustomerCatalogProductDto;
}

export function ProductPurchaseBox({ product }: ProductPurchaseBoxProps) {
  const router = useRouter();
  const {
    getItemQuantity,
    addToCart,
    updateQuantity: updateCartQuantity,
    incrementQuantity,
    decrementQuantity,
  } = usePortalCart();

  const [selectedVariantId, setSelectedVariantId] = React.useState<string | null>(
    product.variants.length > 0 ? product.variants[0].id : null
  );
  const [selectedQty, setSelectedQty] = React.useState(1);
  const [isUpdating, setIsUpdating] = React.useState(false);
  const [addedSuccess, setAddedSuccess] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [shareSuccess, setShareSuccess] = React.useState(false);

  // Active pricing based on variant or base product
  const activeVariant = product.variants.find((v) => v.id === selectedVariantId);
  const sellingPrice = activeVariant ? activeVariant.sellingPrice : product.sellingPrice;
  const mrp = activeVariant ? activeVariant.mrp : product.mrp;
  const discountPercentage = activeVariant ? activeVariant.discountPercentage : product.discountPercentage;
  const isAvailable = activeVariant ? activeVariant.isAvailable : product.isAvailable;
  const availability = activeVariant ? activeVariant.availability : product.availability;
  const sku = activeVariant ? activeVariant.sku : product.sku;

  const inCartQuantity = getItemQuantity(product.id, selectedVariantId);

  const handleAddToCart = async () => {
    if (!isAvailable || isUpdating) return;
    setIsUpdating(true);
    setErrorMsg(null);

    try {
      const res = await addToCart(product.id, selectedVariantId, selectedQty);
      if (res.success) {
        setAddedSuccess(true);
        setTimeout(() => setAddedSuccess(false), 2500);
      } else if (res.requiresAuth) {
        router.push(`/login?callbackUrl=/shop/${product.slug}`);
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
      if (res.requiresAuth) {
        router.push(`/login?callbackUrl=/shop/${product.slug}`);
      } else if (!res.success) {
        setErrorMsg(res.error || "Failed to update quantity");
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

  const handleShare = async () => {
    const shareUrl = typeof window !== "undefined" ? window.location.href : "";
    if (navigator.share) {
      try {
        await navigator.share({
          title: product.name,
          text: `Check out ${product.name} at Lalgopal Essentials Siliguri`,
          url: shareUrl,
        });
      } catch (_err) {
        // User cancelled or fallback
      }
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl);
      setShareSuccess(true);
      setTimeout(() => setShareSuccess(false), 2000);
    }
  };

  return (
    <div className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 md:p-8 text-slate-900 shadow-xs">
      {/* Category / Brand Breadcrumb & Share Button */}
      <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          {product.brand && (
            <span className="font-bold text-emerald-700 uppercase tracking-wider">{product.brand.name}</span>
          )}
          {product.brand && product.category && <span>•</span>}
          {product.category && <span>{product.category.name}</span>}
          <span>•</span>
          <span className="font-mono text-slate-400">SKU: {sku}</span>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleShare}
          className="text-slate-500 hover:text-slate-900 hover:bg-slate-100 h-8 px-2.5 text-xs gap-1.5 rounded-xl shrink-0"
        >
          {shareSuccess ? <Check className="h-4 w-4 text-emerald-600" /> : <Share2 className="h-4 w-4" />}
          <span>{shareSuccess ? "Link Copied!" : "Share"}</span>
        </Button>
      </div>

      {/* Product Title */}
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">
          {product.name}
        </h1>
        {product.description && (
          <p className="text-xs sm:text-sm text-slate-600 line-clamp-3 leading-relaxed">
            {product.description}
          </p>
        )}
      </div>

      {/* Price Section */}
      <div className="rounded-2xl bg-slate-50 p-4 border border-slate-200 space-y-1">
        <div className="flex items-baseline gap-3">
          <span className="text-3xl sm:text-4xl font-black text-slate-900">₹{sellingPrice.toFixed(2)}</span>
          {mrp > sellingPrice && (
            <span className="text-base sm:text-lg text-slate-400 line-through">₹{mrp.toFixed(2)}</span>
          )}
          {discountPercentage > 0 && (
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 border border-emerald-200">
              Save {discountPercentage}%
            </span>
          )}
        </div>
        <p className="text-[11px] text-slate-500">
          Inclusive of all applicable store taxes • Sold per <strong>{product.unitName}</strong>
        </p>
      </div>

      {/* Stock Availability Badge */}
      <div className="flex items-center gap-2">
        <span className="text-xs font-semibold text-slate-500">Availability:</span>
        {availability === "IN_STOCK" && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 border border-emerald-200">
            <ShieldCheck className="h-4 w-4" /> In Stock & Ready for Fast Delivery
          </span>
        )}
        {availability === "LOW_STOCK" && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800 border border-amber-200 animate-pulse">
            <AlertCircle className="h-4 w-4" /> Only a Few Left in Stock
          </span>
        )}
        {availability === "OUT_OF_STOCK" && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700 border border-rose-200">
            <AlertCircle className="h-4 w-4" /> Currently Out of Stock
          </span>
        )}
      </div>

      {/* Variants Selector Chips */}
      {product.hasVariants && product.variants.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-slate-200">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
            Select Size / Packaging Option
          </label>
          <div className="flex flex-wrap items-center gap-2.5">
            {product.variants.map((v) => {
              const isSelected = selectedVariantId === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelectedVariantId(v.id)}
                  className={`flex flex-col items-start px-3.5 py-2 rounded-xl border transition-all ${
                    isSelected
                      ? "bg-emerald-600 border-emerald-600 text-white shadow-xs scale-105"
                      : "bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300"
                  }`}
                >
                  <span className="text-xs font-bold">{v.name}</span>
                  <span className="text-[10px] opacity-80 mt-0.5">₹{v.sellingPrice.toFixed(2)}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Quantity & Add to Cart */}
      <div className="space-y-3 pt-2">
        {inCartQuantity > 0 ? (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="flex items-center justify-between rounded-2xl bg-emerald-50 border border-emerald-300 p-1.5 shadow-xs flex-1">
              <button
                type="button"
                onClick={handleDecrement}
                disabled={isUpdating}
                className="h-11 w-11 rounded-xl bg-white border border-emerald-200 flex items-center justify-center text-emerald-800 hover:bg-emerald-100 disabled:opacity-40 transition-colors shadow-xs"
                title="Decrease quantity in cart"
                aria-label="Decrease quantity"
              >
                <Minus className="h-4 w-4" />
              </button>

              <div className="flex flex-col items-center px-4">
                <span className="font-black text-lg text-emerald-950 leading-tight">
                  {inCartQuantity}
                </span>
                <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">
                  in your cart
                </span>
              </div>

              <button
                type="button"
                onClick={handleIncrement}
                disabled={isUpdating || !isAvailable}
                className="h-11 w-11 rounded-xl bg-emerald-600 flex items-center justify-center text-white hover:bg-emerald-700 disabled:opacity-40 transition-colors shadow-xs"
                title="Increase quantity in cart"
                aria-label="Increase quantity"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <Link href="/cart" className="sm:w-auto">
              <Button
                type="button"
                variant="outline"
                className="w-full h-14 rounded-2xl text-xs font-bold border-slate-300 bg-white text-slate-800 hover:bg-slate-50 px-5 shadow-xs"
              >
                View in Cart
              </Button>
            </Link>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            {/* Quantity selector */}
            <div className="flex items-center rounded-2xl bg-slate-100 border border-slate-200 p-1 shadow-inner">
              <button
                type="button"
                onClick={() => setSelectedQty(Math.max(1, selectedQty - 1))}
                disabled={!isAvailable || selectedQty <= 1 || isUpdating}
                className="h-9 w-9 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-200 disabled:opacity-30 transition-colors"
                aria-label="Decrease initial quantity"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center font-extrabold text-sm text-slate-800">{selectedQty}</span>
              <button
                type="button"
                onClick={() => setSelectedQty(selectedQty + 1)}
                disabled={!isAvailable || selectedQty >= 20 || isUpdating}
                className="h-9 w-9 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-200 disabled:opacity-30 transition-colors"
                aria-label="Increase initial quantity"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            {/* Add to Cart Button */}
            <Button
              type="button"
              onClick={handleAddToCart}
              disabled={!isAvailable || isUpdating}
              variant={addedSuccess ? "outline" : "emerald"}
              className={`flex-1 h-12 rounded-2xl text-sm font-bold gap-2 shadow-xs transition-all text-white ${
                addedSuccess ? "border-emerald-500 text-emerald-700 bg-emerald-50" : ""
              }`}
            >
              {addedSuccess ? (
                <>
                  <Check className="h-5 w-5 text-emerald-600" />
                  <span>Added to Cart!</span>
                </>
              ) : isAvailable ? (
                <>
                  <ShoppingBag className="h-5 w-5" />
                  <span>Add {selectedQty} to Shopping Cart</span>
                </>
              ) : (
                <span>Out of Stock</span>
              )}
            </Button>
          </div>
        )}

        {errorMsg && (
          <p className="text-xs font-medium text-rose-600 flex items-center gap-1">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </p>
        )}
      </div>

      {/* Store Location & Fast Delivery Promises */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-200 text-xs text-slate-500">
        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
          <Truck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-slate-800">Express Delivery</p>
            <p className="text-[11px] text-slate-500">Doorstep delivery within Siliguri</p>
          </div>
        </div>

        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
          <MapPin className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-slate-800">Local Store Pickup</p>
            <p className="text-[11px] text-slate-500">South Deshbandhu Para, Siliguri</p>
          </div>
        </div>
      </div>
    </div>
  );
}

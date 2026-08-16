"use client";

import * as React from "react";
import Link from "next/link";
import { Plus, Minus, Trash2, AlertCircle, ShoppingBag, Loader2 } from "lucide-react";
import { CartItemDto } from "@/types/portal.types";
import { Button } from "@/components/ui/button";

interface CartItemListProps {
  items: CartItemDto[];
  onUpdateQuantity: (itemId: string, quantity: number) => Promise<void>;
  onRemoveItem: (itemId: string) => Promise<void>;
  updatingItemId: string | null;
}

export function CartItemList({
  items,
  onUpdateQuantity,
  onRemoveItem,
  updatingItemId,
}: CartItemListProps) {
  return (
    <div className="space-y-3">
      {items.map((item) => {
        const isUpdating = updatingItemId === item.id;
        const savingsPerUnit = item.mrp > item.unitPrice ? item.mrp - item.unitPrice : 0;
        const totalSavings = savingsPerUnit * item.quantity;

        return (
          <div
            key={item.id}
            className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-2xl border border-slate-200 bg-white hover:border-slate-300 transition-all text-slate-900 shadow-xs"
          >
            {/* Product Thumbnail & Details */}
            <div className="flex items-center gap-3.5 flex-1 min-w-0">
              <div className="h-16 w-16 rounded-xl bg-slate-50 p-2 shrink-0 border border-slate-200 flex items-center justify-center">
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.productName}
                    className="max-h-full max-w-full object-contain mix-blend-multiply"
                  />
                ) : (
                  <ShoppingBag className="h-6 w-6 text-slate-400" />
                )}
              </div>

              <div className="space-y-1 min-w-0 flex-1">
                <h4 className="text-sm font-bold text-slate-900 truncate leading-snug">
                  {item.productName}
                </h4>

                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  {item.variantName && (
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[11px] font-semibold text-emerald-700">
                      {item.variantName}
                    </span>
                  )}
                  <span className="font-mono text-slate-400 text-[11px]">SKU: {item.sku}</span>
                </div>

                {/* Price & Savings */}
                <div className="flex items-baseline gap-2 pt-0.5">
                  <span className="text-sm font-extrabold text-slate-900">₹{item.unitPrice.toFixed(2)}</span>
                  {item.mrp > item.unitPrice && (
                    <span className="text-xs text-slate-400 line-through">₹{item.mrp.toFixed(2)}</span>
                  )}
                  {totalSavings > 0 && (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                      Save ₹{totalSavings.toFixed(2)}
                    </span>
                  )}
                </div>

                {!item.isAvailable && (
                  <p className="text-[11px] font-medium text-rose-600 flex items-center gap-1 pt-0.5">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>Item currently unavailable or out of stock</span>
                  </p>
                )}
              </div>
            </div>

            {/* Quantity Controller & Total */}
            <div className="flex items-center justify-between sm:justify-end gap-5 w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-0 border-slate-100">
              {/* Quantity Selector */}
              <div className="flex items-center rounded-xl bg-slate-100 border border-slate-200 p-0.5">
                <button
                  type="button"
                  onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
                  disabled={isUpdating}
                  className="h-7 w-7 rounded-lg flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-200 disabled:opacity-30 transition-colors"
                >
                  <Minus className="h-3 w-3" />
                </button>
                <span className="w-8 text-center font-bold text-xs text-slate-800">
                  {isUpdating ? <Loader2 className="h-3 w-3 animate-spin mx-auto text-emerald-600" /> : item.quantity}
                </span>
                <button
                  type="button"
                  onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                  disabled={isUpdating}
                  className="h-7 w-7 rounded-lg flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-200 disabled:opacity-30 transition-colors"
                >
                  <Plus className="h-3 w-3" />
                </button>
              </div>

              {/* Line Total */}
              <div className="text-right min-w-[70px]">
                <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider">Total</span>
                <span className="text-base font-extrabold text-slate-900">₹{item.lineTotal.toFixed(2)}</span>
              </div>

              {/* Delete button */}
              <button
                type="button"
                onClick={() => onRemoveItem(item.id)}
                disabled={isUpdating}
                className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                title="Remove Item"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

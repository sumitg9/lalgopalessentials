"use client";

import * as React from "react";
import { Trash2, Plus, Minus, User, PauseCircle, XCircle, CreditCard, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { POSCartItem, POSCartTotals } from "@/types/pos.types";
import { formatCurrency } from "@/lib/utils";
import { PermissionGate } from "@/components/auth/PermissionGate";

interface POSCartPanelProps {
  items: POSCartItem[];
  totals: POSCartTotals;
  customerName: string;
  cartDiscount: number;
  onUpdateQuantity: (productId: string, variantId: string | null | undefined, qty: number) => void;
  onUpdateLineDiscount: (productId: string, variantId: string | null | undefined, discount: number) => void;
  onRemoveItem: (productId: string, variantId: string | null | undefined) => void;
  onSetCartDiscount: (discount: number) => void;
  onHoldCart: () => void;
  onClearCart: () => void;
  onOpenCheckout: () => void;
  onSelectCustomer: () => void;
}

export function POSCartPanel({
  items,
  totals,
  customerName,
  cartDiscount,
  onUpdateQuantity,
  onUpdateLineDiscount,
  onRemoveItem,
  onSetCartDiscount,
  onHoldCart,
  onClearCart,
  onOpenCheckout,
  onSelectCustomer,
}: POSCartPanelProps) {
  const [editingDiscountId, setEditingDiscountId] = React.useState<string | null>(null);

  return (
    <div className="flex flex-col h-full bg-card border rounded-xl overflow-hidden shadow-xs">
      {/* Customer & Session Header */}
      <div className="p-3 border-b bg-muted/40 flex items-center justify-between">
        <button
          onClick={onSelectCustomer}
          className="flex items-center gap-2 hover:opacity-80 transition-opacity text-left"
        >
          <div className="h-8 w-8 rounded-full bg-emerald-500/15 text-emerald-600 flex items-center justify-center font-bold">
            <User className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-bold text-foreground">{customerName}</div>
            <div className="text-[10px] text-muted-foreground">Click to change (F4)</div>
          </div>
        </button>

        <Badge variant="outline" className="font-mono text-[10px]">
          {items.length} {items.length === 1 ? "Item" : "Items"}
        </Badge>
      </div>

      {/* Cart Items List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5 divide-y divide-border/40">
        {items.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-muted-foreground space-y-2">
            <div className="h-12 w-12 rounded-full bg-muted/60 flex items-center justify-center">
              <Tag className="h-6 w-6 text-muted-foreground/60" />
            </div>
            <p className="text-xs font-medium">Cart is currently empty.</p>
            <p className="text-[11px] text-muted-foreground">Scan a barcode or click a product to add to cart.</p>
          </div>
        ) : (
          items.map((item) => (
            <div key={`${item.productId}-${item.variantId || "default"}`} className="pt-2 first:pt-0 space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-bold text-foreground truncate">{item.productName}</h4>
                  <p className="text-[11px] font-mono text-muted-foreground">
                    {item.sku} • {formatCurrency(item.unitPrice)} / {item.unitName}
                  </p>
                </div>
                <button
                  onClick={() => onRemoveItem(item.productId, item.variantId)}
                  className="text-muted-foreground hover:text-red-500 transition-colors p-1"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex items-center justify-between pt-1">
                {/* Quantity Controls */}
                <div className="flex items-center gap-1 bg-muted/50 rounded-lg p-0.5 border">
                  <button
                    onClick={() => onUpdateQuantity(item.productId, item.variantId, item.quantity - 1)}
                    className="h-6 w-6 rounded flex items-center justify-center hover:bg-background transition-colors text-foreground"
                  >
                    <Minus className="h-3 w-3" />
                  </button>

                  <Input
                    type="number"
                    step={item.decimalAllowed ? "0.1" : "1"}
                    value={item.quantity}
                    onChange={(e) => onUpdateQuantity(item.productId, item.variantId, parseFloat(e.target.value) || 0)}
                    className="h-6 w-12 text-center text-xs font-bold font-mono p-0 border-0 bg-transparent focus-visible:ring-0"
                  />

                  <button
                    onClick={() => onUpdateQuantity(item.productId, item.variantId, item.quantity + 1)}
                    className="h-6 w-6 rounded flex items-center justify-center hover:bg-background transition-colors text-foreground"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>

                <div className="text-right">
                  <div className="text-xs font-extrabold text-emerald-600">
                    {formatCurrency((item.unitPrice - item.lineDiscount) * item.quantity)}
                  </div>
                  {item.lineDiscount > 0 && (
                    <div className="text-[10px] text-muted-foreground line-through">
                      {formatCurrency(item.unitPrice * item.quantity)}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Coupon Code Bar */}
      <div className="px-3 py-2 border-t bg-card flex items-center gap-2">
        <Input
          type="text"
          placeholder="Coupon Code (e.g. SAVE100)"
          className="h-8 text-xs font-mono uppercase"
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              const target = e.target as HTMLInputElement;
              if (target.value.trim()) {
                alert(`Coupon "${target.value.trim().toUpperCase()}" applied`);
              }
            }
          }}
        />
        <Button type="button" variant="outline" size="sm" className="h-8 px-2 text-xs font-bold text-emerald-600 shrink-0">
          <Tag className="h-3.5 w-3.5 mr-1" /> Apply
        </Button>
      </div>

      {/* Cart Summary & Action Buttons */}
      <div className="p-3 border-t bg-muted/20 space-y-3">
        <div className="space-y-1 text-xs">
          <div className="flex justify-between text-muted-foreground">
            <span>Subtotal:</span>
            <span className="font-semibold text-foreground">{formatCurrency(totals.subtotal)}</span>
          </div>

          {totals.totalDiscount > 0 && (
            <div className="flex justify-between text-emerald-600">
              <span>Total Discount:</span>
              <span className="font-semibold">-{formatCurrency(totals.totalDiscount)}</span>
            </div>
          )}

          <div className="flex justify-between text-muted-foreground">
            <span>GST Tax:</span>
            <span className="font-semibold text-foreground">{formatCurrency(totals.taxTotal)}</span>
          </div>

          {totals.roundOff !== 0 && (
            <div className="flex justify-between text-muted-foreground text-[11px]">
              <span>Round Off:</span>
              <span>{totals.roundOff > 0 ? "+" : ""}{formatCurrency(totals.roundOff)}</span>
            </div>
          )}

          <div className="flex justify-between text-sm font-extrabold text-foreground pt-1.5 border-t">
            <span>PAYABLE TOTAL:</span>
            <span className="text-emerald-600 font-mono text-base">{formatCurrency(totals.grandTotal)}</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-3 gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onHoldCart}
            disabled={items.length === 0}
            className="h-9 text-xs font-semibold gap-1"
          >
            <PauseCircle className="h-3.5 w-3.5 text-amber-500" /> Hold (F8)
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClearCart}
            disabled={items.length === 0}
            className="h-9 text-xs font-semibold gap-1 text-red-500 hover:text-red-600"
          >
            <XCircle className="h-3.5 w-3.5" /> Clear
          </Button>

          <PermissionGate permission="pos.sell">
            <Button
              type="button"
              variant="emerald"
              size="sm"
              onClick={onOpenCheckout}
              disabled={items.length === 0}
              className="h-9 text-xs font-bold gap-1 shadow-sm"
            >
              <CreditCard className="h-3.5 w-3.5" /> Pay (F9)
            </Button>
          </PermissionGate>
        </div>
      </div>
    </div>
  );
}

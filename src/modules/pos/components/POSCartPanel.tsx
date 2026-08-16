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
  enableGst?: boolean;
  lastAutoSavedAt?: string | null;
  onUpdateQuantity: (productId: string, variantId: string | null | undefined, qty: number) => void;
  onUpdateLineDiscount: (productId: string, variantId: string | null | undefined, discount: number) => void;
  onRemoveItem: (productId: string, variantId: string | null | undefined) => void;
  onSetCartDiscount: (discount: number) => void;
  onHoldCart: () => void;
  onClearCart: () => void;
  onOpenCheckout: () => void;
  onSelectCustomer: () => void;
  onAddCustomItem?: () => void;
}

export function POSCartPanel({
  items,
  totals,
  customerName,
  cartDiscount,
  enableGst = true,
  lastAutoSavedAt,
  onUpdateQuantity,
  onUpdateLineDiscount,
  onRemoveItem,
  onSetCartDiscount,
  onHoldCart,
  onClearCart,
  onOpenCheckout,
  onSelectCustomer,
  onAddCustomItem,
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
            <div className="text-xs font-bold text-foreground flex items-center gap-1">
              <span>{customerName}</span>
              {lastAutoSavedAt && items.length > 0 && (
                <span className="text-[9px] text-emerald-600 dark:text-emerald-400 font-normal">
                  (Auto-saved)
                </span>
              )}
            </div>
            <div className="text-[10px] text-muted-foreground">Click to change (F4)</div>
          </div>
        </button>

        <div className="flex items-center gap-1.5">
          {onAddCustomItem && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onAddCustomItem}
              className="h-7 px-2 text-[11px] font-semibold gap-1 text-emerald-600 border-emerald-500/30 hover:bg-emerald-500/10"
              title="Add Custom / Loose Item (F6)"
            >
              <Plus className="h-3 w-3" /> Custom Item
            </Button>
          )}

          {!enableGst && (
            <Badge variant="outline" className="text-[10px] bg-muted/50 border-muted text-muted-foreground">
              Non-GST
            </Badge>
          )}
          <Badge variant="outline" className="font-mono text-[10px]">
            {items.length} {items.length === 1 ? "Item" : "Items"}
          </Badge>
        </div>
      </div>

      {/* Cart Items List */}
      <div className="flex-1 overflow-y-auto divide-y">
        {items.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center p-6 text-center text-muted-foreground space-y-3">
            <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center">
              <Tag className="h-6 w-6 text-muted-foreground/60" />
            </div>
            <div>
              <p className="text-xs font-semibold text-foreground">POS Terminal Cart is Empty</p>
              <p className="text-[11px] text-muted-foreground">Scan product barcode or click catalog items to start billing.</p>
            </div>
            {onAddCustomItem && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onAddCustomItem}
                className="gap-1.5 text-xs font-semibold text-emerald-600"
              >
                <Plus className="h-3.5 w-3.5" /> Add Loose / Custom Item
              </Button>
            )}
          </div>
        ) : (
          items.map((item) => (
            <div key={`${item.productId}-${item.variantId || "base"}`} className="p-3 hover:bg-muted/30 transition-colors space-y-1.5 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <h4 className="font-bold text-foreground leading-tight truncate">{item.productName}</h4>
                  <div className="flex items-center gap-2 text-[10px] text-muted-foreground mt-0.5">
                    <span className="font-mono">SKU: {item.sku}</span>
                    {enableGst && item.taxRate > 0 && <Badge variant="outline" className="text-[9px] px-1 py-0">{item.taxRate}% GST</Badge>}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onRemoveItem(item.productId, item.variantId)}
                  className="text-muted-foreground hover:text-red-500 p-1"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-1 bg-muted/60 rounded-lg p-0.5 border">
                  <button
                    type="button"
                    onClick={() => onUpdateQuantity(item.productId, item.variantId, item.quantity - 1)}
                    className="h-6 w-6 flex items-center justify-center rounded hover:bg-background text-foreground"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="font-bold font-mono px-2 text-xs">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => onUpdateQuantity(item.productId, item.variantId, item.quantity + 1)}
                    className="h-6 w-6 flex items-center justify-center rounded hover:bg-background text-foreground"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>

                <div className="text-right">
                  <span className="text-xs font-bold text-foreground font-mono block">
                    {formatCurrency((item.unitPrice - item.lineDiscount) * item.quantity)}
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    @{formatCurrency(item.unitPrice)} / {item.unitName}
                  </span>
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

          {enableGst && totals.taxTotal > 0 && (
            <div className="flex justify-between text-muted-foreground">
              <span>GST Tax (CGST+SGST):</span>
              <span className="font-semibold text-foreground">{formatCurrency(totals.taxTotal)}</span>
            </div>
          )}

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

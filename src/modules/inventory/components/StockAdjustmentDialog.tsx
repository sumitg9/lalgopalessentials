"use client";

import * as React from "react";
import { SlidersHorizontal, AlertTriangle, ArrowRight, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InventoryListItem, StockAdjustmentInput } from "@/types/inventory.types";
import { InventoryTransactionType } from "@/types/prisma-enums";

interface StockAdjustmentDialogProps {
  open: boolean;
  item: InventoryListItem | null;
  onOpenChange: (open: boolean) => void;
  onSubmit: (input: StockAdjustmentInput) => Promise<void>;
}

export function StockAdjustmentDialog({
  open,
  item,
  onOpenChange,
  onSubmit,
}: StockAdjustmentDialogProps) {
  const [type, setType] = React.useState<InventoryTransactionType>("ADJUSTMENT");
  const [quantity, setQuantity] = React.useState<string>("0");
  const [unitCost, setUnitCost] = React.useState<string>("");
  const [reason, setReason] = React.useState<string>("Stock Correction");
  const [notes, setNotes] = React.useState<string>("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (item) {
      setType("ADJUSTMENT");
      setQuantity("0");
      setUnitCost(item.averageCost.toString());
      setReason("Stock Correction");
      setNotes("");
      setErrorMessage(null);
    }
  }, [item]);

  if (!item) return null;

  const currentStock = item.quantity;
  const changeQty = parseFloat(quantity) || 0;

  // Determine actual direction based on movement type
  const isDecreaseType = ["MANUAL_DECREASE", "DAMAGE", "EXPIRY", "LOSS", "STOCK_CORRECTION"].includes(type);
  const finalChange = isDecreaseType ? -Math.abs(changeQty) : Math.abs(changeQty);
  const newStock = currentStock + finalChange;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (changeQty === 0) {
      setErrorMessage("Adjustment quantity change cannot be zero");
      return;
    }

    if (!reason.trim()) {
      setErrorMessage("Please select or enter a valid adjustment reason");
      return;
    }

    if (newStock < 0 && !item.allowNegativeStock) {
      setErrorMessage(`Insufficient Stock: Resulting stock (${newStock}) cannot be negative when negative stock is disabled for this product.`);
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      await onSubmit({
        storeId: item.storeId,
        productId: item.productId,
        variantId: item.variantId || undefined,
        type,
        quantityChange: finalChange,
        unitCost: unitCost ? parseFloat(unitCost) : item.averageCost,
        reason,
        notes,
      });
      onOpenChange(false);
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to adjust stock balance");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <SlidersHorizontal className="h-5 w-5 text-emerald-600" /> Stock Count Adjustment
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs pt-1">
          {/* Target Product Summary Box */}
          <div className="p-3 rounded-lg border bg-muted/30 space-y-1">
            <div className="flex items-center justify-between font-bold text-foreground">
              <span>{item.productName}</span>
              <span className="font-mono text-muted-foreground">{item.sku}</span>
            </div>
            <div className="flex items-center gap-4 text-muted-foreground">
              <span>Store: <strong>{item.storeName}</strong></span>
              <span>Current On Hand: <strong className="text-foreground">{currentStock} {item.unitName}</strong></span>
              <span>Available: <strong className="text-emerald-600">{item.availableQuantity} {item.unitName}</strong></span>
            </div>
          </div>

          {errorMessage && (
            <div className="p-2.5 rounded-lg bg-destructive/15 border border-destructive/30 text-red-500 font-medium flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="font-semibold">Adjustment Movement Type *</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as InventoryTransactionType)}
                className="w-full h-9 rounded-lg border bg-background px-3 text-xs text-foreground focus:outline-none"
              >
                <option value="ADJUSTMENT">Stock Adjustment (+/-)</option>
                <option value="MANUAL_INCREASE">Manual Stock Increase (+)</option>
                <option value="MANUAL_DECREASE">Manual Stock Decrease (-)</option>
                <option value="OPENING_STOCK">Opening Stock (+)</option>
                <option value="DAMAGE">Damaged Stock (-)</option>
                <option value="EXPIRY">Expired Stock (-)</option>
                <option value="LOSS">Stolen / Lost Stock (-)</option>
                <option value="STOCK_CORRECTION">Stock Audit Correction (-)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold">Quantity ({item.unitName}) *</label>
              <Input
                type="number"
                step={item.decimalAllowed ? "0.001" : "1"}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="e.g. 5"
                className="h-9 text-xs font-bold"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="font-semibold">Reason Category *</label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full h-9 rounded-lg border bg-background px-3 text-xs text-foreground focus:outline-none"
              >
                <option value="Physical Audit Count">Physical Audit Count</option>
                <option value="Damage In Transit">Damage In Transit</option>
                <option value="Expired Shelf Batch">Expired Shelf Batch</option>
                <option value="Theft / Unexplained Loss">Theft / Unexplained Loss</option>
                <option value="Stock Correction">Stock Correction</option>
                <option value="Supplier Sample / Promo">Supplier Sample / Promo</option>
                <option value="Manual Increase">Manual Increase</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold">Unit Cost (₹)</label>
              <Input
                type="number"
                step="0.01"
                value={unitCost}
                onChange={(e) => setUnitCost(e.target.value)}
                placeholder="Avg Cost"
                className="h-9 text-xs"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="font-semibold">Auditor Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Provide explanation for inventory audit trail..."
              rows={2}
              className="w-full rounded-lg border bg-background p-2 text-xs text-foreground focus:outline-none"
            />
          </div>

          {/* Live Preview Box */}
          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between text-xs font-semibold">
            <div className="text-muted-foreground">
              Current: <strong className="text-foreground">{currentStock}</strong>
            </div>
            <div className="flex items-center gap-1 text-emerald-600 font-bold">
              <span>{finalChange >= 0 ? `+${finalChange}` : finalChange}</span>
              <ArrowRight className="h-4 w-4" />
            </div>
            <div>
              New Stock: <strong className="text-emerald-700 dark:text-emerald-400 font-extrabold text-sm">{newStock} {item.unitName}</strong>
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting} variant="emerald">
              {isSubmitting ? (
                <div className="flex items-center gap-1.5">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Saving Adjustment...</span>
                </div>
              ) : (
                "Confirm Stock Adjustment"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

"use client";

import * as React from "react";
import { ArrowLeftRight, AlertTriangle, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StoreTransferInput } from "@/types/inventory.types";

interface StoreTransferDialogProps {
  open: boolean;
  stores: { id: string; name: string }[];
  products: { id: string; name: string; sku: string }[];
  onOpenChange: (open: boolean) => void;
  onSubmit: (input: StoreTransferInput) => Promise<void>;
}

export function StoreTransferDialog({
  open,
  stores,
  products,
  onOpenChange,
  onSubmit,
}: StoreTransferDialogProps) {
  const [sourceStoreId, setSourceStoreId] = React.useState<string>(stores[0]?.id || "");
  const [destStoreId, setDestStoreId] = React.useState<string>(stores[1]?.id || "");
  const [productId, setProductId] = React.useState<string>(products[0]?.id || "");
  const [quantity, setQuantity] = React.useState<string>("1");
  const [notes, setNotes] = React.useState<string>("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (stores.length >= 2) {
      setSourceStoreId(stores[0].id);
      setDestStoreId(stores[1].id);
    }
  }, [stores]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sourceStoreId === destStoreId) {
      setErrorMessage("Destination store must be different from source store");
      return;
    }

    const qty = parseFloat(quantity) || 0;
    if (qty <= 0) {
      setErrorMessage("Transfer quantity must be greater than zero");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      await onSubmit({
        sourceStoreId,
        destStoreId,
        productId,
        quantity: qty,
        notes,
      });
      onOpenChange(false);
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to complete inter-store transfer");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <ArrowLeftRight className="h-5 w-5 text-emerald-600" /> Inter-Store Stock Transfer
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs pt-1">
          {errorMessage && (
            <div className="p-2.5 rounded-lg bg-destructive/15 border border-destructive/30 text-red-500 font-medium flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="font-semibold">Source Store (Outward) *</label>
              <select
                value={sourceStoreId}
                onChange={(e) => setSourceStoreId(e.target.value)}
                className="w-full h-9 rounded-lg border bg-background px-3 text-xs text-foreground focus:outline-none"
              >
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold">Destination Store (Inward) *</label>
              <select
                value={destStoreId}
                onChange={(e) => setDestStoreId(e.target.value)}
                className="w-full h-9 rounded-lg border bg-background px-3 text-xs text-foreground focus:outline-none"
              >
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="font-semibold">Product SKU *</label>
              <select
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className="w-full h-9 rounded-lg border bg-background px-3 text-xs text-foreground focus:outline-none"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold">Transfer Quantity *</label>
              <Input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="Quantity"
                className="h-9 text-xs font-bold"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="font-semibold">Transfer Notes / Waybill Ref</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Driver details, vehicle number, or dispatch reference..."
              rows={2}
              className="w-full rounded-lg border bg-background p-2 text-xs text-foreground focus:outline-none"
            />
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting} variant="emerald">
              {isSubmitting ? (
                <div className="flex items-center gap-1.5">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Transferring Stock...</span>
                </div>
              ) : (
                "Execute Inter-Store Transfer"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

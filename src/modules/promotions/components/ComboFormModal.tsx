"use client";

import * as React from "react";
import { PackageCheck, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ComboFormValues } from "@/types/promotions.types";
import { ComboType } from "@/types/prisma-enums";

interface ComboFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: ComboFormValues) => Promise<void>;
  isLoading?: boolean;
}

export function ComboFormModal({
  open,
  onOpenChange,
  onSubmit,
  isLoading = false,
}: ComboFormModalProps) {
  const [name, setName] = React.useState("");
  const [sku, setSku] = React.useState("");
  const [comboType, setComboType] = React.useState<ComboType>("FIXED_BUNDLE");
  const [price, setPrice] = React.useState<number>(199);
  const [buyQuantity, setBuyQuantity] = React.useState<number>(2);
  const [getQuantity, setGetQuantity] = React.useState<number>(1);
  const [productId, setProductId] = React.useState("");
  const [quantity, setQuantity] = React.useState<number>(1);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !sku.trim() || !productId.trim() || isLoading) return;
    onSubmit({
      name: name.trim(),
      sku: sku.trim().toUpperCase(),
      price,
      isActive: true,
      items: [{ productId: productId.trim(), quantity }],
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <PackageCheck className="h-5 w-5 text-emerald-600" /> Create Combo / Bundle Offer
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs pt-1">
          <div className="space-y-1">
            <label className="font-semibold text-foreground">Combo Offer Name *</label>
            <Input
              type="text"
              placeholder="e.g. Breakfast Combo (Bread + Butter)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-9 text-xs"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-semibold text-foreground">Offer Type</label>
              <select
                value={comboType}
                onChange={(e) => setComboType(e.target.value as ComboType)}
                className="h-9 w-full rounded-lg border bg-background px-3 text-xs font-semibold"
              >
                <option value="FIXED_BUNDLE">Fixed Price Bundle</option>
                <option value="BUY_X_GET_Y">Buy X Get Y Free</option>
                <option value="QUANTITY_DISCOUNT">Quantity Discount</option>
                <option value="MULTI_BUY">Multi-Buy Discount</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-foreground">Bundle SKU *</label>
              <Input
                type="text"
                placeholder="e.g. CMB-BFAST-01"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="h-9 text-xs font-mono uppercase"
                required
              />
            </div>
          </div>

          {comboType === "BUY_X_GET_Y" ? (
            <div className="grid grid-cols-2 gap-3 bg-muted/20 p-2.5 rounded-lg border">
              <div className="space-y-1">
                <label className="font-semibold text-foreground">Buy Quantity (X)</label>
                <Input
                  type="number"
                  value={buyQuantity}
                  onChange={(e) => setBuyQuantity(parseInt(e.target.value) || 1)}
                  className="h-9 text-xs font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-foreground">Get Free Quantity (Y)</label>
                <Input
                  type="number"
                  value={getQuantity}
                  onChange={(e) => setGetQuantity(parseInt(e.target.value) || 1)}
                  className="h-9 text-xs font-mono"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-1">
              <label className="font-semibold text-foreground">Special Bundle Price (₹) *</label>
              <Input
                type="number"
                value={price}
                onChange={(e) => setPrice(parseFloat(e.target.value) || 0)}
                className="h-9 text-xs font-mono font-bold"
                required
              />
            </div>
          )}

          <div className="space-y-1">
            <label className="font-semibold text-foreground">Primary Product Component ID *</label>
            <Input
              type="text"
              placeholder="Enter Component Product ID"
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="h-9 text-xs font-mono"
              required
            />
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading} variant="emerald" className="gap-1.5 font-bold text-xs">
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Combo Offer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

"use client";

import * as React from "react";
import { PlusCircle, Tag, IndianRupee } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface POSCustomItemModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAddCustomItem: (item: {
    name: string;
    price: number;
    quantity: number;
    unitName: string;
    taxRate?: number;
  }) => void;
}

export function POSCustomItemModal({ open, onOpenChange, onAddCustomItem }: POSCustomItemModalProps) {
  const [name, setName] = React.useState("");
  const [price, setPrice] = React.useState<number>(0);
  const [quantity, setQuantity] = React.useState<number>(1);
  const [unitName, setUnitName] = React.useState("PCS");

  React.useEffect(() => {
    if (open) {
      setName("");
      setPrice(0);
      setQuantity(1);
      setUnitName("PCS");
    }
  }, [open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || price <= 0 || quantity <= 0) {
      alert("Please enter a valid item name, positive price, and quantity");
      return;
    }

    onAddCustomItem({
      name: name.trim(),
      price,
      quantity,
      unitName: unitName.toUpperCase().trim() || "PCS",
      taxRate: 0,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <PlusCircle className="h-5 w-5 text-emerald-600" />
            <span>Add Custom / Loose Item to Cart</span>
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs pt-1">
          <div className="space-y-1.5">
            <label className="font-semibold text-foreground">Item Name / Description *</label>
            <Input
              type="text"
              placeholder="e.g. Loose Sugar, Fresh Vegetables, Custom Item"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-10 text-xs"
              required
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="font-semibold text-foreground">Unit Price (₹) *</label>
              <Input
                type="number"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                value={price || ""}
                onChange={(e) => setPrice(parseFloat(e.target.value) || 0)}
                className="h-10 text-xs font-mono font-bold"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-foreground">Quantity *</label>
              <Input
                type="number"
                step="1"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(parseFloat(e.target.value) || 1)}
                className="h-10 text-xs font-mono font-bold"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="font-semibold text-foreground">Unit</label>
            <select
              value={unitName}
              onChange={(e) => setUnitName(e.target.value)}
              className="h-10 w-full rounded-lg border bg-background px-3 text-xs font-medium"
            >
              <option value="PCS">Pieces (PCS)</option>
              <option value="KG">Kilogram (KG)</option>
              <option value="PACK">Pack (PACK)</option>
              <option value="LTR">Litre (LTR)</option>
              <option value="GM">Gram (GM)</option>
            </select>
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="emerald" className="gap-1.5 font-bold text-xs">
              <PlusCircle className="h-4 w-4" /> Add to Cart
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

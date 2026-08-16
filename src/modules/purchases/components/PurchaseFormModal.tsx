"use client";

import * as React from "react";
import { Plus, Trash2, Loader2, DollarSign, Package } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CreatePurchaseInput, CreatePurchaseItemInput } from "../services/purchase.service";

interface SupplierOption {
  id: string;
  name: string;
}

interface ProductOption {
  id: string;
  name: string;
  sku: string;
  purchasePrice: number;
}

interface PurchaseFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: CreatePurchaseInput) => Promise<void>;
  suppliers: SupplierOption[];
  products: ProductOption[];
  isLoading?: boolean;
}

export function PurchaseFormModal({
  open,
  onOpenChange,
  onSubmit,
  suppliers,
  products,
  isLoading = false,
}: PurchaseFormModalProps) {
  const [supplierId, setSupplierId] = React.useState("");
  const [invoiceNumber, setInvoiceNumber] = React.useState("");
  const [purchaseDate, setPurchaseDate] = React.useState(new Date().toISOString().slice(0, 10));
  const [status, setStatus] = React.useState<"RECEIVED" | "ORDERED" | "DRAFT">("RECEIVED");
  const [notes, setNotes] = React.useState("");

  const [items, setItems] = React.useState<CreatePurchaseItemInput[]>([
    { productId: "", quantity: 10, unitCost: 50, batchNumber: "" },
  ]);

  React.useEffect(() => {
    if (open) {
      if (suppliers.length > 0 && !supplierId) setSupplierId(suppliers[0].id);
      setInvoiceNumber(`PO-${Date.now().toString().slice(-6)}`);
      setPurchaseDate(new Date().toISOString().slice(0, 10));
      setStatus("RECEIVED");
      setNotes("");
      if (products.length > 0) {
        setItems([
          {
            productId: products[0].id,
            quantity: 10,
            unitCost: products[0].purchasePrice || 50,
            batchNumber: `BAT-${Date.now().toString().slice(-4)}`,
          },
        ]);
      }
    }
  }, [open, suppliers, products]);

  const handleProductChange = (index: number, productId: string) => {
    const prod = products.find((p) => p.id === productId);
    setItems((prev) => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        productId,
        unitCost: prod?.purchasePrice || 50,
      };
      return updated;
    });
  };

  const handleItemChange = (index: number, field: keyof CreatePurchaseItemInput, value: any) => {
    setItems((prev) => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        [field]: value,
      };
      return updated;
    });
  };

  const addItemRow = () => {
    setItems((prev) => [
      ...prev,
      {
        productId: products[0]?.id || "",
        quantity: 10,
        unitCost: products[0]?.purchasePrice || 50,
        batchNumber: `BAT-${Date.now().toString().slice(-4)}`,
      },
    ]);
  };

  const removeItemRow = (index: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const grandTotal = items.reduce((sum, item) => sum + item.quantity * item.unitCost, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierId || !invoiceNumber || items.length === 0) return;

    for (const it of items) {
      if (!it.productId) {
        alert("Please select a product for each line item");
        return;
      }
      if (it.quantity <= 0 || it.unitCost <= 0) {
        alert("Quantity and purchase unit cost must be greater than 0");
        return;
      }
    }

    await onSubmit({
      supplierId,
      invoiceNumber,
      purchaseDate,
      status,
      notes,
      items,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <Package className="h-5 w-5 text-emerald-600" />
            <span>Record Inward Stock / Purchase Order</span>
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs pt-2">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="font-bold text-slate-700">Supplier *</label>
              <select
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="w-full h-9 rounded-lg border bg-background px-3 text-xs"
                required
              >
                <option value="">Select Supplier</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-700">Invoice / PO Number *</label>
              <Input
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                placeholder="e.g. INV-1002"
                required
                className="h-9 text-xs font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-700">Purchase Date</label>
              <Input
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                className="h-9 text-xs"
              />
            </div>
          </div>

          {/* Line Items */}
          <div className="space-y-2 pt-2 border-t">
            <div className="flex items-center justify-between">
              <label className="font-bold text-slate-800 text-xs">Purchase Line Items</label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addItemRow}
                className="h-7 text-[11px] gap-1"
              >
                <Plus className="h-3 w-3" /> Add Product
              </Button>
            </div>

            <div className="space-y-2">
              {items.map((item, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-12 gap-2 items-center bg-slate-50 p-2.5 rounded-xl border border-slate-200"
                >
                  <div className="col-span-5 space-y-0.5">
                    <label className="text-[10px] text-slate-500 font-semibold">Product</label>
                    <select
                      value={item.productId}
                      onChange={(e) => handleProductChange(idx, e.target.value)}
                      className="w-full h-8 rounded-md border bg-background px-2 text-xs"
                      required
                    >
                      <option value="">Select Product</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.sku})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-span-2 space-y-0.5">
                    <label className="text-[10px] text-slate-500 font-semibold">Qty</label>
                    <Input
                      type="number"
                      min={0.001}
                      step={0.5}
                      value={item.quantity}
                      onChange={(e) => handleItemChange(idx, "quantity", Number(e.target.value))}
                      className="h-8 text-xs font-mono"
                      required
                    />
                  </div>

                  <div className="col-span-2 space-y-0.5">
                    <label className="text-[10px] text-slate-500 font-semibold">Cost (₹)</label>
                    <Input
                      type="number"
                      min={0.01}
                      step={0.5}
                      value={item.unitCost}
                      onChange={(e) => handleItemChange(idx, "unitCost", Number(e.target.value))}
                      className="h-8 text-xs font-mono"
                      required
                    />
                  </div>

                  <div className="col-span-2 space-y-0.5">
                    <label className="text-[10px] text-slate-500 font-semibold">Total</label>
                    <p className="text-xs font-bold font-mono text-emerald-700 pt-1">
                      ₹{(item.quantity * item.unitCost).toFixed(2)}
                    </p>
                  </div>

                  <div className="col-span-1 flex justify-end pt-3">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeItemRow(idx)}
                      disabled={items.length <= 1}
                      className="h-7 w-7 p-0 text-rose-500 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t bg-slate-50/80 p-3 rounded-xl">
            <div>
              <span className="text-xs text-slate-500">Total Purchase Value:</span>
              <p className="text-lg font-black text-slate-900 font-mono">₹{grandTotal.toFixed(2)}</p>
            </div>

            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="emerald"
                size="sm"
                disabled={isLoading}
                className="gap-1 font-bold text-xs"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Processing Inward...</span>
                  </>
                ) : (
                  <span>Post Purchase & Create Batches</span>
                )}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

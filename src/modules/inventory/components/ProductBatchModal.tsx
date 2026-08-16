"use client";

import * as React from "react";
import { Layers, Calendar, DollarSign, Package, AlertCircle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { getProductBatchesAction } from "@/modules/purchases/actions/purchase.actions";
import { InventoryBatchItem } from "@/types/inventory-costing.types";
import { formatCurrency, formatDate } from "@/lib/utils";
import { CenteredLoader } from "@/components/ui/loading-spinner";

interface ProductBatchModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  productId: string;
  productName: string;
  sku: string;
  storeId: string;
}

export function ProductBatchModal({
  open,
  onOpenChange,
  productId,
  productName,
  sku,
  storeId,
}: ProductBatchModalProps) {
  const [batches, setBatches] = React.useState<InventoryBatchItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    if (open && productId) {
      setIsLoading(true);
      getProductBatchesAction(storeId, productId)
        .then((data) => setBatches(data || []))
        .catch(() => setBatches([]))
        .finally(() => setIsLoading(false));
    }
  }, [open, productId, storeId]);

  const totalRemainingValuation = batches.reduce(
    (sum, b) => sum + b.quantityRemaining * b.unitCost,
    0
  );
  const totalRemainingUnits = batches.reduce((sum, b) => sum + b.quantityRemaining, 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <Layers className="h-5 w-5 text-emerald-600" />
            <span>Purchase Batches & FIFO Costing Details</span>
          </DialogTitle>
          <DialogDescription className="text-xs">
            Product: <strong>{productName}</strong> ({sku})
          </DialogDescription>
        </DialogHeader>

        {/* Summary Card */}
        <div className="grid grid-cols-3 gap-3 bg-slate-50 p-3 rounded-xl border">
          <div>
            <span className="text-[10px] text-slate-500 font-bold uppercase">Total Batches</span>
            <p className="text-sm font-bold font-mono text-slate-800">{batches.length}</p>
          </div>
          <div>
            <span className="text-[10px] text-slate-500 font-bold uppercase">Remaining Stock</span>
            <p className="text-sm font-bold font-mono text-slate-800">{totalRemainingUnits.toFixed(2)} units</p>
          </div>
          <div>
            <span className="text-[10px] text-slate-500 font-bold uppercase">FIFO Inventory Value</span>
            <p className="text-sm font-bold font-mono text-emerald-600">{formatCurrency(totalRemainingValuation)}</p>
          </div>
        </div>

        {/* Batches Table */}
        <div className="rounded-xl border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="text-xs">Batch #</TableHead>
                <TableHead className="text-xs">Received Date</TableHead>
                <TableHead className="text-xs">Supplier / Source</TableHead>
                <TableHead className="text-xs text-right">Unit Cost</TableHead>
                <TableHead className="text-xs text-right">Inward Qty</TableHead>
                <TableHead className="text-xs text-right">Remaining Qty</TableHead>
                <TableHead className="text-xs text-right">Remaining Value</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-8">
                    <CenteredLoader label="Loading batches..." />
                  </TableCell>
                </TableRow>
              ) : batches.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-xs text-muted-foreground">
                    No purchase batches recorded yet for this product.
                  </TableCell>
                </TableRow>
              ) : (
                batches.map((b) => (
                  <TableRow key={b.id} className={b.quantityRemaining <= 0 ? "opacity-50 bg-slate-50/50" : ""}>
                    <TableCell className="font-mono text-xs font-bold text-foreground">
                      {b.batchNumber || "N/A"}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDate(b.receivedAt)}
                    </TableCell>
                    <TableCell className="text-xs">
                      <div className="font-semibold text-slate-800">{b.supplierName}</div>
                      {b.purchaseInvoiceNumber && (
                        <div className="text-[10px] text-slate-400 font-mono">
                          Inv #{b.purchaseInvoiceNumber}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-right font-mono font-bold">
                      {formatCurrency(b.unitCost)}
                    </TableCell>
                    <TableCell className="text-xs text-right font-mono text-muted-foreground">
                      {b.quantityReceived}
                    </TableCell>
                    <TableCell className="text-xs text-right font-mono font-bold text-slate-800">
                      {b.quantityRemaining > 0 ? (
                        <span className="text-emerald-700">{b.quantityRemaining}</span>
                      ) : (
                        <span className="text-slate-400">0 (Depleted)</span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-right font-mono font-bold text-emerald-600">
                      {formatCurrency(b.quantityRemaining * b.unitCost)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </DialogContent>
    </Dialog>
  );
}

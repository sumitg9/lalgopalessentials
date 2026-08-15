"use client";

import * as React from "react";
import { Printer, CheckCircle2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ReceiptService, ReceiptData } from "../services/receipt.service";

interface ReceiptModalProps {
  open: boolean;
  receiptData: ReceiptData | null;
  onOpenChange: (open: boolean) => void;
  onNewSale?: () => void;
}

export function ReceiptModal({ open, receiptData, onOpenChange, onNewSale }: ReceiptModalProps) {
  const [widthMm, setWidthMm] = React.useState<58 | 80>(80);

  if (!receiptData) return null;

  const handlePrint = () => {
    const htmlContent = ReceiptService.generateThermalReceiptHtml(receiptData, widthMm);
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    printWindow.document.write(htmlContent);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 250);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" /> Sale Completed Successfully
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 text-xs pt-1">
          <div className="flex items-center justify-between bg-card p-3 rounded-xl border">
            <div>
              <span className="text-muted-foreground block text-[11px]">Receipt Number</span>
              <span className="font-mono font-bold text-foreground text-sm">{receiptData.orderNumber}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">Width:</span>
              <select
                value={widthMm}
                onChange={(e) => setWidthMm(parseInt(e.target.value) as 58 | 80)}
                className="h-8 rounded-lg border bg-background px-2 text-xs font-semibold"
              >
                <option value={80}>80 mm Thermal</option>
                <option value={58}>58 mm Thermal</option>
              </select>
            </div>
          </div>

          {/* Thermal Receipt Box Preview */}
          <div className="p-4 rounded-xl border bg-white text-black font-mono text-[11px] max-h-80 overflow-y-auto space-y-2">
            <div className="text-center">
              <div className="font-bold text-sm uppercase">{receiptData.storeName}</div>
              <div className="text-[9px] text-gray-600">Ph: {receiptData.storePhone || "011-23456789"}</div>
            </div>

            <div className="border-b border-dashed border-gray-400 py-1">
              <div>Invoice #: {receiptData.orderNumber}</div>
              <div>Date: {new Date(receiptData.createdAt).toLocaleTimeString("en-IN")}</div>
              <div>Cashier: {receiptData.cashierName}</div>
            </div>

            <div className="space-y-1">
              {receiptData.items.map((item, idx) => (
                <div key={idx} className="flex justify-between">
                  <span className="truncate max-w-[180px]">{item.name} x{item.quantity}</span>
                  <span>₹{item.lineTotal.toFixed(2)}</span>
                </div>
              ))}
            </div>

            <div className="border-t border-dashed border-gray-400 pt-1.5 font-bold flex justify-between text-xs">
              <span>TOTAL PAID:</span>
              <span>₹{receiptData.grandTotal.toFixed(2)}</span>
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
            <Button type="button" variant="emerald" onClick={handlePrint} className="gap-1.5 text-xs font-bold">
              <Printer className="h-4 w-4" /> Print Receipt
            </Button>
            {onNewSale && (
              <Button type="button" variant="default" onClick={onNewSale} className="text-xs font-bold">
                Start New Sale
              </Button>
            )}
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}

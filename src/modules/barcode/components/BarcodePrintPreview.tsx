"use client";

import * as React from "react";
import { Printer, X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { PrintableLabelItem, LabelSize } from "@/types/barcode.types";
import { BarcodePrintService } from "../services/barcode-print.service";
import { formatCurrency } from "@/lib/utils";

interface BarcodePrintPreviewProps {
  open: boolean;
  items: PrintableLabelItem[];
  onOpenChange: (open: boolean) => void;
}

export function BarcodePrintPreview({ open, items, onOpenChange }: BarcodePrintPreviewProps) {
  const [size, setSize] = React.useState<LabelSize>("medium");
  const [showPrice, setShowPrice] = React.useState(true);
  const [showSKU, setShowSKU] = React.useState(true);
  const [showStoreName, setShowStoreName] = React.useState(false);

  const config = BarcodePrintService.getDefaultConfig(size);
  config.showPrice = showPrice;
  config.showSKU = showSKU;
  config.showStoreName = showStoreName;

  const handlePrint = () => {
    const htmlContent = BarcodePrintService.generatePrintableHtml(items, config);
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
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <Printer className="h-5 w-5 text-emerald-600" /> Barcode Label Print Preview
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 text-xs pt-1">
          {/* Controls Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-card p-3 rounded-xl border">
            <div className="space-y-1">
              <label className="font-semibold text-muted-foreground">Label Dimensions</label>
              <select
                value={size}
                onChange={(e) => setSize(e.target.value as LabelSize)}
                className="w-full h-8 rounded-lg border bg-background px-2 text-xs text-foreground focus:outline-none"
              >
                <option value="small">Small (38 x 25 mm)</option>
                <option value="medium">Medium (50 x 30 mm)</option>
                <option value="large">Large (75 x 50 mm)</option>
              </select>
            </div>

            <div className="flex items-center gap-2 pt-4">
              <label className="flex items-center gap-1.5 cursor-pointer font-medium">
                <input type="checkbox" checked={showPrice} onChange={(e) => setShowPrice(e.target.checked)} className="rounded border-muted text-emerald-600" />
                <span>Show Price</span>
              </label>
            </div>

            <div className="flex items-center gap-2 pt-4">
              <label className="flex items-center gap-1.5 cursor-pointer font-medium">
                <input type="checkbox" checked={showSKU} onChange={(e) => setShowSKU(e.target.checked)} className="rounded border-muted text-emerald-600" />
                <span>Show SKU</span>
              </label>
            </div>

            <div className="flex items-center gap-2 pt-4">
              <label className="flex items-center gap-1.5 cursor-pointer font-medium">
                <input type="checkbox" checked={showStoreName} onChange={(e) => setShowStoreName(e.target.checked)} className="rounded border-muted text-emerald-600" />
                <span>Store Name</span>
              </label>
            </div>
          </div>

          {/* Live Preview Container */}
          <div className="p-4 rounded-xl border bg-muted/20 min-h-48 max-h-80 overflow-y-auto">
            <div className="flex flex-wrap gap-3 justify-center">
              {items.map((item, idx) => (
                <div
                  key={idx}
                  className="bg-white text-black p-2.5 rounded border border-gray-300 shadow-xs flex flex-col justify-between items-center text-center font-mono"
                  style={{ width: `${config.widthMm * 3}px`, height: `${config.heightMm * 3}px` }}
                >
                  {showStoreName && <span className="text-[9px] font-bold text-gray-500 uppercase">{item.storeName}</span>}
                  <span className="text-[11px] font-bold truncate max-w-full">{item.productName}</span>
                  {showSKU && <span className="text-[9px] text-gray-600">SKU: {item.sku}</span>}
                  <div className="text-lg font-bold tracking-widest my-0.5">*{item.barcode}*</div>
                  <span className="text-[10px]">{item.barcode}</span>
                  {showPrice && (
                    <span className="text-xs font-extrabold text-black">
                      {formatCurrency(item.sellingPrice)}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="button" variant="emerald" onClick={handlePrint} className="gap-1.5 text-xs font-bold">
              <Printer className="h-4 w-4" /> Print Labels
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}

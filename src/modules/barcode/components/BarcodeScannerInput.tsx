"use client";

import * as React from "react";
import Link from "next/link";
import { Scan, Search, AlertTriangle, CheckCircle2, Package, Eye, SlidersHorizontal, Camera } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { BarcodeScanResult } from "@/types/barcode.types";
import { resolveBarcodeAction } from "../actions/barcode.actions";
import { useBarcodeScanner } from "../hooks/use-barcode-scanner";
import { formatCurrency } from "@/lib/utils";

interface BarcodeScannerInputProps {
  storeId?: string;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  onScanResult?: (result: BarcodeScanResult) => void;
  onOpenCameraScanner?: () => void;
  onAddProductDirectly?: (product: any) => void;
}

export function BarcodeScannerInput({
  storeId = "store_delhi_01",
  searchQuery = "",
  onSearchChange,
  onScanResult,
  onOpenCameraScanner,
  onAddProductDirectly,
}: BarcodeScannerInputProps) {
  const [inputCode, setInputCode] = React.useState(searchQuery);
  const [scanResult, setScanResult] = React.useState<BarcodeScanResult | null>(null);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [isResolving, setIsResolving] = React.useState(false);

  React.useEffect(() => {
    setInputCode(searchQuery);
  }, [searchQuery]);

  const handleResolve = React.useCallback(
    async (code: string, source: "hardware" | "camera" | "manual" = "manual") => {
      if (!code.trim()) return;
      setIsResolving(true);
      try {
        const res = await resolveBarcodeAction(code.trim(), storeId, source);
        setScanResult(res);

        if (res.status === "FOUND" && res.product && onAddProductDirectly) {
          onAddProductDirectly(res.product);
          setInputCode("");
          if (onSearchChange) onSearchChange("");
        } else {
          setDialogOpen(true);
        }

        if (onScanResult) onScanResult(res);
      } catch (err: any) {
        setScanResult({
          code,
          source,
          timestamp: new Date().toISOString(),
          status: "INVALID",
          message: err.message || "Failed to resolve barcode",
        });
        setDialogOpen(true);
      } finally {
        setIsResolving(false);
      }
    },
    [storeId, onScanResult, onAddProductDirectly, onSearchChange]
  );

  // Global Hardware Scanner Listener
  useBarcodeScanner({
    onScan: (scannedCode) => {
      setInputCode(scannedCode);
      handleResolve(scannedCode, "hardware");
    },
    enabled: true,
  });

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleResolve(inputCode, "manual");
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputCode(val);
    if (onSearchChange) onSearchChange(val);
  };

  return (
    <div className="space-y-3">
      {/* Scanner Input Bar */}
      <form onSubmit={handleManualSubmit} className="flex items-center gap-2">
        <div className="relative flex-1">
          <Scan className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600 animate-pulse" />
          <Input
            type="search"
            value={inputCode}
            onChange={handleInputChange}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleResolve(inputCode, "manual");
              }
            }}
            placeholder="Scan barcode with scanner or type item name / SKU..."
            className="pl-9 pr-8 h-10 text-xs font-mono"
          />
        </div>

        <Button type="submit" disabled={isResolving} variant="emerald" className="h-10 px-4 text-xs font-semibold gap-1.5">
          <Search className="h-4 w-4" /> Resolve
        </Button>

        {onOpenCameraScanner && (
          <Button type="button" variant="outline" onClick={onOpenCameraScanner} className="h-10 px-3 text-xs font-semibold gap-1.5">
            <Camera className="h-4 w-4 text-emerald-600" /> Camera
          </Button>
        )}
      </form>

      {/* Resolution Result Dialog Modal */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <Scan className="h-5 w-5 text-emerald-600" /> Barcode Scan Resolution
            </DialogTitle>
          </DialogHeader>

          {scanResult && (
            <div className="space-y-4 text-xs pt-1">
              {/* Scan Status Badge */}
              <div className="flex items-center justify-between p-3 rounded-xl border bg-muted/30">
                <span className="font-mono text-muted-foreground">{scanResult.code}</span>
                <Badge
                  variant={
                    scanResult.status === "FOUND"
                      ? "success"
                      : scanResult.status === "INACTIVE"
                      ? "warning"
                      : "destructive"
                  }
                >
                  {scanResult.status}
                </Badge>
              </div>

              {scanResult.status === "FOUND" && scanResult.product && (
                <div className="space-y-3">
                  <div className="flex items-start gap-3 p-3 rounded-xl border bg-card">
                    {scanResult.product.imageUrl ? (
                      <img src={scanResult.product.imageUrl} alt={scanResult.product.name} className="h-14 w-14 rounded-lg object-cover border" />
                    ) : (
                      <div className="h-14 w-14 rounded-lg bg-emerald-500/15 text-emerald-600 flex items-center justify-center font-bold">
                        <Package className="h-7 w-7" />
                      </div>
                    )}

                    <div className="flex-1 space-y-1">
                      <h4 className="font-bold text-sm text-foreground">{scanResult.product.name}</h4>
                      <p className="text-[11px] font-mono text-muted-foreground">SKU: {scanResult.product.sku}</p>
                      <div className="flex items-center gap-3 pt-1">
                        <span className="text-sm font-extrabold text-emerald-600">{formatCurrency(scanResult.product.sellingPrice)}</span>
                        {scanResult.inventory && (
                          <span className={`font-semibold ${scanResult.inventory.available <= 0 ? "text-red-500" : "text-foreground"}`}>
                            Stock: {scanResult.inventory.available} {scanResult.product.unitName}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {scanResult.status === "INACTIVE" && (
                <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-400 font-semibold space-y-1">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>Barcode is Inactive</span>
                  </div>
                  <p className="text-[11px] font-normal">This barcode is currently inactive and cannot be billed during POS checkout.</p>
                </div>
              )}

              {scanResult.status === "NOT_FOUND" && (
                <div className="p-3 rounded-xl bg-destructive/15 border border-destructive/30 text-red-500 font-semibold space-y-1">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>Barcode Not Found</span>
                  </div>
                  <p className="text-[11px] font-normal">No product SKU in this store is assigned to barcode &quot;{scanResult.code}&quot;.</p>
                </div>
              )}

              <DialogFooter className="pt-2">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Close</Button>
                {scanResult.status === "FOUND" && scanResult.product && (
                  <Link href={`/products/${scanResult.product.id}`}>
                    <Button variant="emerald" className="gap-1 text-xs">
                      <Eye className="h-3.5 w-3.5" /> View Product SKU
                    </Button>
                  </Link>
                )}
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

"use client";

import * as React from "react";
import { Printer } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BarcodePrintPreview } from "@/modules/barcode/components/BarcodePrintPreview";
import { BarcodeService } from "@/modules/barcode/services/barcode.service";
import { PrintableLabelItem, BarcodeListItem } from "@/types/barcode.types";

export default function BarcodePrintPage() {
  const [barcodes, setBarcodes] = React.useState<BarcodeListItem[]>([]);
  const [selectedItems, setSelectedItems] = React.useState<PrintableLabelItem[]>([]);
  const [previewOpen, setPreviewOpen] = React.useState(false);

  const storeId = "store_delhi_01";

  React.useEffect(() => {
    BarcodeService.listBarcodes(storeId, { page: 1, pageSize: 50 }).then((res) => {
      setBarcodes(res.items);
      if (res.items.length > 0) {
        setSelectedItems(
          res.items.map((i) => ({
            productName: i.productName,
            sku: i.sku,
            barcode: i.barcode,
            barcodeType: i.type,
            sellingPrice: i.sellingPrice,
            mrp: i.sellingPrice * 1.1,
            storeName: "Lalgopal Essentials",
            copies: 1,
          }))
        );
      }
    });
  }, []);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <PageHeader
        title="Barcode Label Print Workspace"
        description="Configure printable barcode labels and preview sheets for thermal barcode printers"
      >
        <Button variant="emerald" size="sm" onClick={() => setPreviewOpen(true)} className="gap-1.5 text-xs font-bold shadow-sm">
          <Printer className="h-4 w-4" /> Open Print Preview Sheet
        </Button>
      </PageHeader>

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-bold">Print Queue ({selectedItems.length} Products)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-xs">
          <div className="space-y-2">
            {selectedItems.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 rounded-lg border bg-muted/20">
                <div>
                  <span className="font-bold text-foreground">{item.productName}</span>
                  <span className="font-mono text-muted-foreground ml-2">({item.barcode})</span>
                </div>
                <div className="flex items-center gap-2">
                  <span>Copies:</span>
                  <input
                    type="number"
                    min="1"
                    value={item.copies}
                    onChange={(e) => {
                      const val = parseInt(e.target.value) || 1;
                      setSelectedItems((prev) => {
                        const copy = [...prev];
                        copy[idx].copies = val;
                        return copy;
                      });
                    }}
                    className="w-16 h-8 rounded border text-center font-bold"
                  />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <BarcodePrintPreview
        open={previewOpen}
        items={selectedItems}
        onOpenChange={setPreviewOpen}
      />
    </div>
  );
}

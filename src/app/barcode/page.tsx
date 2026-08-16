"use client";

import * as React from "react";
import Link from "next/link";
import { Wand2, Printer, Download, Upload, Scan } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { BarcodeTable } from "@/modules/barcode/components/BarcodeTable";
import { BarcodeFilters } from "@/modules/barcode/components/BarcodeFilters";
import { BarcodeScannerInput } from "@/modules/barcode/components/BarcodeScannerInput";
import { CameraBarcodeScanner } from "@/modules/barcode/components/CameraBarcodeScanner";
import { BarcodePrintPreview } from "@/modules/barcode/components/BarcodePrintPreview";
import { BarcodeService } from "@/modules/barcode/services/barcode.service";
import { CategoryService } from "@/modules/products/services/category.service";
import { BrandService } from "@/modules/products/services/brand.service";
import { BarcodeExportService } from "@/modules/barcode/services/barcode-export.service";
import { BarcodeFilterParams, BarcodeListItem, PrintableLabelItem } from "@/types/barcode.types";
import { PermissionGate } from "@/components/auth/PermissionGate";

export default function BarcodePage() {
  const [filters, setFilters] = React.useState<BarcodeFilterParams>({ page: 1, pageSize: 10 });
  const [items, setItems] = React.useState<BarcodeListItem[]>([]);
  const [total, setTotal] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(1);
  const [isLoading, setIsLoading] = React.useState(true);

  const [categories, setCategories] = React.useState<{ id: string; name: string }[]>([]);
  const [brands, setBrands] = React.useState<{ id: string; name: string }[]>([]);

  const [cameraScanOpen, setCameraScanOpen] = React.useState(false);
  const [printPreviewOpen, setPrintPreviewOpen] = React.useState(false);
  const [printItems, setPrintItems] = React.useState<PrintableLabelItem[]>([]);

  const storeId = "store_delhi_01";
  const userId = "usr_admin";

  const fetchBarcodeData = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const [res, catList, brandList] = await Promise.all([
        BarcodeService.listBarcodes(storeId, filters),
        CategoryService.listCategories(storeId),
        BrandService.listBrands(storeId),
      ]);

      setItems(res.items);
      setTotal(res.total);
      setTotalPages(res.totalPages);
      setCategories(catList);
      setBrands(brandList);
    } catch (_err) {
      setItems([]);
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  React.useEffect(() => {
    fetchBarcodeData();
  }, [fetchBarcodeData]);

  const handleExportExcel = async () => {
    const buffer = await BarcodeExportService.exportBarcodesExcel(items);
    const blob = new Blob([new Uint8Array(buffer)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `lalgopal_barcodes_export_${Date.now()}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleToggleStatus = async (id: string, currentStatus: boolean) => {
    await BarcodeService.updateBarcode(id, storeId, userId, { isActive: !currentStatus });
    fetchBarcodeData();
  };

  const handleSetPrimary = async (id: string) => {
    await BarcodeService.setPrimaryBarcode(id, storeId, userId);
    fetchBarcodeData();
  };

  const handleDelete = async (id: string, code: string) => {
    if (confirm(`Are you sure you want to delete barcode "${code}"?`)) {
      await BarcodeService.deleteBarcode(id, storeId, userId);
      fetchBarcodeData();
    }
  };

  const handlePrintSingle = (item: BarcodeListItem) => {
    setPrintItems([
      {
        productName: item.productName,
        sku: item.sku,
        barcode: item.barcode,
        barcodeType: item.type,
        sellingPrice: item.sellingPrice,
        mrp: item.sellingPrice * 1.1,
        storeName: "Lalgopal Essentials",
        copies: 1,
      },
    ]);
    setPrintPreviewOpen(true);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <PageHeader
        title="Barcode Directory & Scanner Infrastructure"
        description="Manage product barcodes, EAN-13 check digit validation, USB hardware scanners, and browser camera scanning"
      >
        <PermissionGate permission="barcode.export">
          <Button variant="outline" size="sm" onClick={handleExportExcel} className="gap-1.5 text-xs font-semibold">
            <Download className="h-4 w-4 text-emerald-600" /> Export Excel
          </Button>
        </PermissionGate>

        <PermissionGate permission="barcode.import">
          <Link href="/barcodes/import">
            <Button variant="outline" size="sm" className="gap-1.5 text-xs font-semibold">
              <Upload className="h-4 w-4 text-emerald-600" /> Import
            </Button>
          </Link>
        </PermissionGate>

        <PermissionGate permission="barcode.print">
          <Link href="/barcodes/print">
            <Button variant="outline" size="sm" className="gap-1.5 text-xs font-semibold">
              <Printer className="h-4 w-4 text-emerald-600" /> Print Labels
            </Button>
          </Link>
        </PermissionGate>

        <PermissionGate permission="barcode.generate">
          <Link href="/barcodes/generate">
            <Button variant="emerald" size="sm" className="gap-1.5 text-xs font-bold shadow-sm">
              <Wand2 className="h-4 w-4" /> Generate Barcode
            </Button>
          </Link>
        </PermissionGate>
      </PageHeader>

      {/* Hardware & Camera Scanner Interactive Component */}
      <BarcodeScannerInput
        storeId={storeId}
        onOpenCameraScanner={() => setCameraScanOpen(true)}
      />

      <BarcodeFilters
        filters={filters}
        categories={categories}
        brands={brands}
        onChange={setFilters}
        onReset={() => setFilters({ page: 1, pageSize: 10 })}
      />

      <BarcodeTable
        items={items}
        total={total}
        page={filters.page || 1}
        pageSize={filters.pageSize || 10}
        totalPages={totalPages}
        isLoading={isLoading}
        onPageChange={(p) => setFilters((prev) => ({ ...prev, page: p }))}
        onPageSizeChange={(s) => setFilters((prev) => ({ ...prev, pageSize: s, page: 1 }))}
        onToggleStatus={handleToggleStatus}
        onSetPrimary={handleSetPrimary}
        onDelete={handleDelete}
        onPrintItem={handlePrintSingle}
      />

      {/* Camera Barcode Scanner Modal */}
      <CameraBarcodeScanner
        open={cameraScanOpen}
        onOpenChange={setCameraScanOpen}
        onScan={(code) => {
          setFilters((prev) => ({ ...prev, search: code, page: 1 }));
        }}
      />

      {/* Barcode Print Preview Modal */}
      <BarcodePrintPreview
        open={printPreviewOpen}
        items={printItems}
        onOpenChange={setPrintPreviewOpen}
      />
    </div>
  );
}

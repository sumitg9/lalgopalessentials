"use client";

import * as React from "react";
import Link from "next/link";
import { SlidersHorizontal, ArrowLeftRight, Download, Upload, AlertTriangle, AlertCircle, PieChart } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { InventoryTable } from "@/modules/inventory/components/InventoryTable";
import { InventoryFilters } from "@/modules/inventory/components/InventoryFilters";
import { StockAdjustmentDialog } from "@/modules/inventory/components/StockAdjustmentDialog";
import { StoreTransferDialog } from "@/modules/inventory/components/StoreTransferDialog";
import { ProductBatchModal } from "@/modules/inventory/components/ProductBatchModal";
import { getInventoryListAction, getValuationSummaryAction, adjustStockAction, transferStockAction } from "@/modules/inventory/actions/inventory.actions";
import { listCategoriesAction } from "@/modules/products/actions/category.actions";
import { listBrandsAction } from "@/modules/products/actions/brand.actions";
import { InventoryExportService } from "@/modules/inventory/services/inventory-export.service";
import { InventoryFilterParams, InventoryListItem, StockAdjustmentInput, StoreTransferInput } from "@/types/inventory.types";
import { PermissionGate } from "@/components/auth/PermissionGate";
import { formatCurrency } from "@/lib/utils";

export default function InventoryPage() {
  const [filters, setFilters] = React.useState<InventoryFilterParams>({ page: 1, pageSize: 10 });
  const [items, setItems] = React.useState<InventoryListItem[]>([]);
  const [total, setTotal] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(1);
  const [isLoading, setIsLoading] = React.useState(true);

  const [categories, setCategories] = React.useState<{ id: string; name: string }[]>([]);
  const [brands, setBrands] = React.useState<{ id: string; name: string }[]>([]);
  const [valuationSummary, setValuationSummary] = React.useState<{
    totalValuationAmount: number;
    lowStockCount: number;
    outOfStockCount: number;
  }>({ totalValuationAmount: 0, lowStockCount: 0, outOfStockCount: 0 });

  const [selectedAdjustItem, setSelectedAdjustItem] = React.useState<InventoryListItem | null>(null);
  const [adjustDialogOpen, setAdjustDialogOpen] = React.useState(false);
  const [transferDialogOpen, setTransferDialogOpen] = React.useState(false);
  const [selectedBatchItem, setSelectedBatchItem] = React.useState<InventoryListItem | null>(null);
  const [batchModalOpen, setBatchModalOpen] = React.useState(false);

  const storeId = "store_delhi_01";
  const userId = "usr_admin";

  const fetchInventoryData = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const [res, catList, brandList, valSummary] = await Promise.all([
        getInventoryListAction(storeId, filters),
        listCategoriesAction(storeId),
        listBrandsAction(storeId),
        getValuationSummaryAction(storeId),
      ]);

      setItems(res.items);
      setTotal(res.total);
      setTotalPages(res.totalPages);
      setCategories(catList);
      setBrands(brandList);
      setValuationSummary({
        totalValuationAmount: valSummary.totalValuationAmount,
        lowStockCount: valSummary.lowStockCount,
        outOfStockCount: valSummary.outOfStockCount,
      });
    } catch (_err) {
      setItems([]);
    } finally {
      setIsLoading(false);
    }
  }, [filters, storeId]);

  React.useEffect(() => {
    fetchInventoryData();
  }, [fetchInventoryData]);

  const handleExportExcel = async () => {
    const buffer = await InventoryExportService.exportInventoryExcel(items);
    const blob = new Blob([new Uint8Array(buffer)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `lalgopal_inventory_export_${Date.now()}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleAdjustSubmit = async (input: StockAdjustmentInput) => {
    await adjustStockAction(storeId, userId, input);
    fetchInventoryData();
  };

  const handleTransferSubmit = async (input: StoreTransferInput) => {
    await transferStockAction(userId, input);
    fetchInventoryData();
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <PageHeader
        title="Inventory Stock Levels & Balances"
        description="Monitor physical stock on hand, reserved stock, low stock thresholds, and inventory valuation across stores"
      >
        <PermissionGate permission="inventory.export">
          <Button variant="outline" size="sm" onClick={handleExportExcel} className="gap-1.5 text-xs font-semibold">
            <Download className="h-4 w-4 text-emerald-600" /> Export Excel
          </Button>
        </PermissionGate>

        <PermissionGate permission="inventory.import">
          <Link href="/inventory/import">
            <Button variant="outline" size="sm" className="gap-1.5 text-xs font-semibold">
              <Upload className="h-4 w-4 text-emerald-600" /> Import Stock
            </Button>
          </Link>
        </PermissionGate>

        <PermissionGate permission="inventory.transfer">
          <Button variant="outline" size="sm" onClick={() => setTransferDialogOpen(true)} className="gap-1.5 text-xs font-semibold">
            <ArrowLeftRight className="h-4 w-4 text-emerald-600" /> Transfer Stock
          </Button>
        </PermissionGate>

        <PermissionGate permission="inventory.adjust">
          <Link href="/inventory/adjust">
            <Button variant="emerald" size="sm" className="gap-1.5 text-xs font-bold shadow-sm">
              <SlidersHorizontal className="h-4 w-4" /> Bulk Stock Audit
            </Button>
          </Link>
        </PermissionGate>
      </PageHeader>

      {/* Top 3 Quick Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link href="/inventory/valuation">
          <Card className="hover:border-emerald-500/50 transition-colors cursor-pointer">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-muted-foreground">Total Physical Valuation</p>
                <h4 className="text-xl font-extrabold text-emerald-600 mt-1">{formatCurrency(valuationSummary.totalValuationAmount)}</h4>
              </div>
              <PieChart className="h-8 w-8 text-emerald-600/30" />
            </CardContent>
          </Card>
        </Link>

        <Link href="/inventory/low-stock">
          <Card className="hover:border-amber-500/50 transition-colors cursor-pointer">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-muted-foreground">Low Stock Warnings</p>
                <h4 className="text-xl font-extrabold text-amber-600 mt-1">{valuationSummary.lowStockCount} Items</h4>
              </div>
              <AlertTriangle className="h-8 w-8 text-amber-600/30" />
            </CardContent>
          </Card>
        </Link>

        <Link href="/inventory/out-of-stock">
          <Card className="hover:border-red-500/50 transition-colors cursor-pointer">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-muted-foreground">Out of Stock Items</p>
                <h4 className="text-xl font-extrabold text-red-500 mt-1">{valuationSummary.outOfStockCount} Items</h4>
              </div>
              <AlertCircle className="h-8 w-8 text-red-500/30" />
            </CardContent>
          </Card>
        </Link>
      </div>

      <InventoryFilters
        filters={filters}
        categories={categories}
        brands={brands}
        onChange={setFilters}
        onReset={() => setFilters({ page: 1, pageSize: 10 })}
      />

      <InventoryTable
        items={items}
        total={total}
        page={filters.page || 1}
        pageSize={filters.pageSize || 10}
        totalPages={totalPages}
        isLoading={isLoading}
        onPageChange={(p) => setFilters((prev) => ({ ...prev, page: p }))}
        onPageSizeChange={(s) => setFilters((prev) => ({ ...prev, pageSize: s, page: 1 }))}
        onSortChange={(f) =>
          setFilters((prev) => ({
            ...prev,
            sortBy: f as any,
            sortOrder: prev.sortBy === f && prev.sortOrder === "asc" ? "desc" : "asc",
          }))
        }
        onOpenAdjust={(item) => {
          setSelectedAdjustItem(item);
          setAdjustDialogOpen(true);
        }}
        onViewBatches={(item) => {
          setSelectedBatchItem(item);
          setBatchModalOpen(true);
        }}
      />

      {/* Stock Adjustment Dialog */}
      <StockAdjustmentDialog
        open={adjustDialogOpen}
        item={selectedAdjustItem}
        onOpenChange={setAdjustDialogOpen}
        onSubmit={handleAdjustSubmit}
      />

      {/* FIFO Batch Details Modal */}
      {selectedBatchItem && (
        <ProductBatchModal
          open={batchModalOpen}
          onOpenChange={setBatchModalOpen}
          productId={selectedBatchItem.productId}
          productName={selectedBatchItem.productName}
          sku={selectedBatchItem.sku}
          storeId={storeId}
        />
      )}

      {/* Inter-Store Transfer Dialog */}
      <StoreTransferDialog
        open={transferDialogOpen}
        stores={[
          { id: "store_delhi_01", name: "Lalgopal Delhi Main Store" },
          { id: "store_mumbai_02", name: "Lalgopal Mumbai Express Store" },
        ]}
        products={items.map((i) => ({ id: i.productId, name: i.productName, sku: i.sku }))}
        onOpenChange={setTransferDialogOpen}
        onSubmit={handleTransferSubmit}
      />
    </div>
  );
}

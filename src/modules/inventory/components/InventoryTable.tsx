"use client";

import * as React from "react";
import Link from "next/link";
import { Eye, SlidersHorizontal, History, ChevronDown, ArrowUpDown, AlertCircle, Layers } from "lucide-react";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { StockStatusBadge } from "./StockStatusBadge";
import { InventoryListItem, ColumnVisibilityInventory } from "@/types/inventory.types";
import { formatCurrency } from "@/lib/utils";
import { TableSkeleton } from "@/components/ui/skeleton";
import { CenteredLoader } from "@/components/ui/loading-spinner";
import { PermissionGate } from "@/components/auth/PermissionGate";

interface InventoryTableProps {
  items: InventoryListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  isLoading?: boolean;
  onPageChange: (newPage: number) => void;
  onPageSizeChange: (newSize: number) => void;
  onSortChange: (field: string) => void;
  onOpenAdjust: (item: InventoryListItem) => void;
  onViewBatches?: (item: InventoryListItem) => void;
}

const DEFAULT_COLUMNS: ColumnVisibilityInventory = {
  product: true,
  sku: true,
  barcode: true,
  category: true,
  store: true,
  onHand: true,
  reserved: true,
  available: true,
  minStock: true,
  status: true,
  averageCost: true,
  valuation: true,
  updatedAt: true,
};

export function InventoryTable({
  items,
  total,
  page,
  pageSize,
  totalPages,
  isLoading = false,
  onPageChange,
  onPageSizeChange,
  onSortChange,
  onOpenAdjust,
  onViewBatches,
}: InventoryTableProps) {
  const [columns, setColumns] = React.useState<ColumnVisibilityInventory>(DEFAULT_COLUMNS);
  const [showColMenu, setShowColMenu] = React.useState(false);

  const toggleColumn = (key: keyof ColumnVisibilityInventory) => {
    setColumns((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  if (isLoading) return <TableSkeleton rows={8} />;

  return (
    <div className="space-y-4">
      {/* Controls Bar: Summary & Column Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-card p-3 rounded-xl border">
        <div className="text-xs font-semibold text-muted-foreground">
          Total Inventory SKUs: <strong className="text-foreground">{total}</strong>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowColMenu(!showColMenu)}
              className="gap-1.5 text-xs h-8"
            >
              <span>Columns</span>
              <ChevronDown className="h-3.5 w-3.5" />
            </Button>

            {showColMenu && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowColMenu(false)} />
                <div className="absolute right-0 mt-2 z-50 w-48 rounded-xl border bg-card p-2 shadow-2xl space-y-1 text-xs">
                  <div className="px-2 py-1 font-semibold text-[11px] text-muted-foreground uppercase">Toggle Columns</div>
                  {Object.keys(columns).map((colKey) => (
                    <label
                      key={colKey}
                      className="flex items-center gap-2 px-2 py-1 hover:bg-muted rounded cursor-pointer capitalize"
                    >
                      <input
                        type="checkbox"
                        checked={columns[colKey as keyof ColumnVisibilityInventory]}
                        onChange={() => toggleColumn(colKey as keyof ColumnVisibilityInventory)}
                        className="rounded border-muted text-emerald-600 focus:ring-emerald-500"
                      />
                      <span>{colKey.replace(/([A-Z])/g, " $1")}</span>
                    </label>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Main Stock Levels Table */}
      <div className="rounded-xl border bg-card overflow-hidden shadow-xs">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40">
              {columns.product && (
                <TableHead onClick={() => onSortChange("product")} className="cursor-pointer">
                  <div className="flex items-center gap-1">Product <ArrowUpDown className="h-3 w-3" /></div>
                </TableHead>
              )}
              {columns.sku && <TableHead>SKU</TableHead>}
              {columns.barcode && <TableHead>Barcode</TableHead>}
              {columns.category && <TableHead>Category</TableHead>}
              {columns.store && <TableHead>Store</TableHead>}
              {columns.onHand && (
                <TableHead onClick={() => onSortChange("onHand")} className="text-right cursor-pointer">
                  <div className="flex items-center justify-end gap-1">On Hand <ArrowUpDown className="h-3 w-3" /></div>
                </TableHead>
              )}
              {columns.reserved && <TableHead className="text-right">Reserved</TableHead>}
              {columns.available && (
                <TableHead onClick={() => onSortChange("available")} className="text-right cursor-pointer">
                  <div className="flex items-center justify-end gap-1">Available <ArrowUpDown className="h-3 w-3" /></div>
                </TableHead>
              )}
              {columns.minStock && <TableHead className="text-right">Min Stock</TableHead>}
              {columns.status && <TableHead className="text-right">Status</TableHead>}
              {columns.averageCost && <TableHead className="text-right">Avg Cost</TableHead>}
              {columns.valuation && (
                <TableHead onClick={() => onSortChange("valuation")} className="text-right cursor-pointer">
                  <div className="flex items-center justify-end gap-1">Valuation <ArrowUpDown className="h-3 w-3" /></div>
                </TableHead>
              )}
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={13} className="py-12">
                  <CenteredLoader label="Loading stock balances..." sublabel="Fetching inventory levels and store stock valuations" />
                </TableCell>
              </TableRow>
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={13} className="text-center py-12 text-sm text-muted-foreground">
                  No inventory records found matching your filters.
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => (
                <TableRow key={item.id} className="hover:bg-muted/30 transition-colors">
                  {columns.product && (
                    <TableCell className="font-semibold text-xs text-foreground">
                      <Link href={`/products/${item.productId}`} className="hover:text-emerald-600 transition-colors">
                        {item.productName}
                      </Link>
                    </TableCell>
                  )}
                  {columns.sku && <TableCell className="font-mono text-xs text-muted-foreground">{item.sku}</TableCell>}
                  {columns.barcode && <TableCell className="font-mono text-xs text-muted-foreground">{item.primaryBarcode || "—"}</TableCell>}
                  {columns.category && <TableCell className="text-xs">{item.categoryName || "—"}</TableCell>}
                  {columns.store && <TableCell className="text-xs text-muted-foreground">{item.storeName}</TableCell>}
                  {columns.onHand && (
                    <TableCell className="text-xs text-right font-bold text-foreground">
                      {item.quantity} {item.unitName}
                    </TableCell>
                  )}
                  {columns.reserved && (
                    <TableCell className="text-xs text-right text-muted-foreground font-medium">
                      {item.reservedQuantity > 0 ? `${item.reservedQuantity} ${item.unitName}` : "—"}
                    </TableCell>
                  )}
                  {columns.available && (
                    <TableCell className={`text-xs text-right font-extrabold ${item.availableQuantity <= 0 ? "text-red-500" : "text-emerald-600"}`}>
                      {item.availableQuantity} {item.unitName}
                    </TableCell>
                  )}
                  {columns.minStock && (
                    <TableCell className="text-xs text-right text-muted-foreground">
                      {item.minimumStock} {item.unitName}
                    </TableCell>
                  )}
                  {columns.status && (
                    <TableCell className="text-right">
                      <StockStatusBadge status={item.status} />
                    </TableCell>
                  )}
                  {columns.averageCost && (
                    <TableCell className="text-xs text-right text-muted-foreground font-mono">
                      {formatCurrency(item.averageCost)}
                    </TableCell>
                  )}
                  {columns.valuation && (
                    <TableCell className="text-xs text-right font-bold text-foreground font-mono">
                      {formatCurrency(item.inventoryValue)}
                    </TableCell>
                  )}
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <PermissionGate permission="inventory.adjust">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onOpenAdjust(item)}
                          className="h-7 px-2 text-[11px] gap-1 text-emerald-600 font-semibold"
                        >
                          <SlidersHorizontal className="h-3 w-3" /> Adjust
                        </Button>
                      </PermissionGate>

                      {onViewBatches && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onViewBatches(item)}
                          className="h-7 px-1.5 text-blue-600 hover:text-blue-800"
                          title="View FIFO Batches & Costs"
                        >
                          <Layers className="h-3.5 w-3.5" />
                        </Button>
                      )}

                      <Link href={`/inventory/${item.id}`}>
                        <Button variant="ghost" size="sm" className="h-7 px-1.5 text-muted-foreground" title="View Details">
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                      </Link>

                      <Link href={`/stock-movements?productId=${item.productId}`}>
                        <Button variant="ghost" size="sm" className="h-7 px-1.5 text-muted-foreground">
                          <History className="h-3.5 w-3.5" />
                        </Button>
                      </Link>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <span>Rows per page:</span>
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="rounded border bg-card px-2 py-1 font-semibold text-foreground focus:outline-none"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span>
            Page <strong className="text-foreground">{page}</strong> of <strong className="text-foreground">{totalPages}</strong>
          </span>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)} className="h-8 px-2">
              Previous
            </Button>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)} className="h-8 px-2">
              Next
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

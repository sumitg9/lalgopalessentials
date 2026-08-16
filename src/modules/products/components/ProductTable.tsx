"use client";

import * as React from "react";
import Link from "next/link";
import {
  Eye,
  Edit,
  Copy,
  Trash2,
  MoreHorizontal,
  ChevronDown,
  CheckSquare,
  Square,
  ArrowUpDown,
  Download,
} from "lucide-react";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/status-badge";
import { ProductListItem, ColumnVisibilityState } from "@/types/product.types";
import { formatCurrency } from "@/lib/utils";
import { TableSkeleton } from "@/components/ui/skeleton";
import { CenteredLoader } from "@/components/ui/loading-spinner";
import { PermissionGate } from "@/components/auth/PermissionGate";

interface ProductTableProps {
  products: ProductListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  isLoading?: boolean;
  onPageChange: (newPage: number) => void;
  onPageSizeChange: (newSize: number) => void;
  onSortChange: (field: string) => void;
  onToggleStatus: (id: string, currentStatus: boolean) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string, name: string) => void;
}

const DEFAULT_COLUMNS: ColumnVisibilityState = {
  product: true,
  sku: true,
  barcode: true,
  category: true,
  brand: true,
  unit: true,
  purchasePrice: false,
  sellingPrice: true,
  mrp: true,
  tax: false,
  status: true,
  updatedAt: true,
};

export function ProductTable({
  products,
  total,
  page,
  pageSize,
  totalPages,
  isLoading = false,
  onPageChange,
  onPageSizeChange,
  onSortChange,
  onToggleStatus,
  onDuplicate,
  onDelete,
}: ProductTableProps) {
  const [columns, setColumns] = React.useState<ColumnVisibilityState>(DEFAULT_COLUMNS);
  const [showColMenu, setShowColMenu] = React.useState(false);
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [activeMenuId, setActiveMenuId] = React.useState<string | null>(null);

  const toggleSelectAll = () => {
    if (selectedIds.length === products.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(products.map((p) => p.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleColumn = (key: keyof ColumnVisibilityState) => {
    setColumns((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  if (isLoading) return <TableSkeleton rows={8} />;

  return (
    <div className="space-y-4">
      {/* Controls Bar: Column Visibility & Bulk Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-card p-3 rounded-xl border">
        <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
          <span>Total Products: <strong className="text-foreground">{total}</strong></span>
          {selectedIds.length > 0 && (
            <Badge variant="success" className="ml-2">
              {selectedIds.length} Selected
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Column Visibility Selector Dropdown */}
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
                        checked={columns[colKey as keyof ColumnVisibilityState]}
                        onChange={() => toggleColumn(colKey as keyof ColumnVisibilityState)}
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

      {/* Main Product Table */}
      <div className="rounded-xl border bg-card overflow-hidden shadow-xs">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40">
              <TableHead className="w-10">
                <button onClick={toggleSelectAll} className="p-1">
                  {selectedIds.length > 0 && selectedIds.length === products.length ? (
                    <CheckSquare className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Square className="h-4 w-4 text-muted-foreground" />
                  )}
                </button>
              </TableHead>
              {columns.product && (
                <TableHead onClick={() => onSortChange("name")} className="cursor-pointer">
                  <div className="flex items-center gap-1">Product <ArrowUpDown className="h-3 w-3" /></div>
                </TableHead>
              )}
              {columns.sku && (
                <TableHead onClick={() => onSortChange("sku")} className="cursor-pointer">
                  <div className="flex items-center gap-1">SKU <ArrowUpDown className="h-3 w-3" /></div>
                </TableHead>
              )}
              {columns.barcode && <TableHead>Barcode</TableHead>}
              {columns.category && <TableHead>Category</TableHead>}
              {columns.brand && <TableHead>Brand</TableHead>}
              {columns.unit && <TableHead>Unit</TableHead>}
              {columns.purchasePrice && (
                <TableHead onClick={() => onSortChange("purchasePrice")} className="text-right cursor-pointer">
                  Purchase Price
                </TableHead>
              )}
              {columns.sellingPrice && (
                <TableHead onClick={() => onSortChange("sellingPrice")} className="text-right cursor-pointer">
                  <div className="flex items-center justify-end gap-1">Selling Price <ArrowUpDown className="h-3 w-3" /></div>
                </TableHead>
              )}
              {columns.mrp && <TableHead className="text-right">MRP</TableHead>}
              {columns.status && <TableHead className="text-right">Status</TableHead>}
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={11} className="py-12">
                  <CenteredLoader label="Loading product catalog..." sublabel="Fetching SKU inventory items from database" />
                </TableCell>
              </TableRow>
            ) : products.length === 0 ? (
              <TableRow>
                <TableCell colSpan={11} className="text-center py-12 text-sm text-muted-foreground">
                  No products found matching the criteria.
                </TableCell>
              </TableRow>
            ) : (
              products.map((p) => (
                <TableRow key={p.id} className="hover:bg-muted/30 transition-colors">
                  <TableCell>
                    <button onClick={() => toggleSelectOne(p.id)} className="p-1">
                      {selectedIds.includes(p.id) ? (
                        <CheckSquare className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <Square className="h-4 w-4 text-muted-foreground" />
                      )}
                    </button>
                  </TableCell>
                  {columns.product && (
                    <TableCell className="font-semibold text-xs text-foreground">
                      <Link href={`/products/${p.id}`} className="hover:text-emerald-600 transition-colors">
                        {p.name}
                      </Link>
                    </TableCell>
                  )}
                  {columns.sku && (
                    <TableCell className="font-mono text-xs text-muted-foreground">{p.sku}</TableCell>
                  )}
                  {columns.barcode && (
                    <TableCell className="font-mono text-xs text-muted-foreground">{p.primaryBarcode}</TableCell>
                  )}
                  {columns.category && <TableCell className="text-xs">{p.categoryName}</TableCell>}
                  {columns.brand && <TableCell className="text-xs text-muted-foreground">{p.brandName}</TableCell>}
                  {columns.unit && <TableCell className="text-xs">{p.unitName}</TableCell>}
                  {columns.purchasePrice && (
                    <TableCell className="text-xs text-right font-medium text-muted-foreground">
                      {formatCurrency(p.purchasePrice)}
                    </TableCell>
                  )}
                  {columns.sellingPrice && (
                    <TableCell className="text-xs text-right font-bold text-emerald-600 whitespace-nowrap">
                      <span>{formatCurrency(p.sellingPrice)}</span>
                      {p.mrp > p.sellingPrice && (
                        <span className="ml-1.5 inline-block text-[10px] font-bold text-emerald-600 bg-emerald-500/10 border border-emerald-500/30 px-1.5 py-0.5 rounded">
                          {Math.round(((p.mrp - p.sellingPrice) / p.mrp) * 100)}% OFF
                        </span>
                      )}
                    </TableCell>
                  )}
                  {columns.mrp && (
                    <TableCell className="text-xs text-right text-muted-foreground line-through">
                      {formatCurrency(p.mrp)}
                    </TableCell>
                  )}
                  {columns.status && (
                    <TableCell className="text-xs text-right">
                      <Badge variant={p.isActive ? "success" : "destructive"}>
                        {p.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                  )}
                  <TableCell className="text-right relative">
                    <button
                      onClick={() => setActiveMenuId(activeMenuId === p.id ? null : p.id)}
                      className="rounded p-1 hover:bg-muted text-muted-foreground hover:text-foreground"
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </button>

                    {activeMenuId === p.id && (
                      <>
                        <div className="fixed inset-0 z-40" onClick={() => setActiveMenuId(null)} />
                        <div className="absolute right-2 top-8 z-50 w-44 rounded-xl border bg-card p-1 shadow-2xl text-xs space-y-0.5 text-left">
                          <Link
                            href={`/products/${p.id}`}
                            className="flex items-center gap-2 px-2.5 py-1.5 hover:bg-muted rounded text-foreground font-medium"
                          >
                            <Eye className="h-3.5 w-3.5" /> View Details
                          </Link>

                          <PermissionGate permission="products.update">
                            <Link
                              href={`/products/${p.id}/edit`}
                              className="flex items-center gap-2 px-2.5 py-1.5 hover:bg-muted rounded text-foreground font-medium"
                            >
                              <Edit className="h-3.5 w-3.5" /> Edit Product
                            </Link>

                            <button
                              onClick={() => {
                                onDuplicate(p.id);
                                setActiveMenuId(null);
                              }}
                              className="flex w-full items-center gap-2 px-2.5 py-1.5 hover:bg-muted rounded text-foreground font-medium"
                            >
                              <Copy className="h-3.5 w-3.5" /> Duplicate
                            </button>

                            <button
                              onClick={() => {
                                onToggleStatus(p.id, p.isActive);
                                setActiveMenuId(null);
                              }}
                              className="flex w-full items-center gap-2 px-2.5 py-1.5 hover:bg-muted rounded text-foreground font-medium"
                            >
                              <Badge variant={p.isActive ? "destructive" : "success"} className="h-2 w-2 p-0 rounded-full" />
                              {p.isActive ? "Deactivate" : "Activate"}
                            </button>
                          </PermissionGate>

                          <PermissionGate permission="products.delete">
                            <button
                              onClick={() => {
                                onDelete(p.id, p.name);
                                setActiveMenuId(null);
                              }}
                              className="flex w-full items-center gap-2 px-2.5 py-1.5 hover:bg-destructive/10 text-destructive rounded font-medium"
                            >
                              <Trash2 className="h-3.5 w-3.5" /> Delete
                            </button>
                          </PermissionGate>
                        </div>
                      </>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination Footer Controls */}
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
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
              className="h-8 px-2"
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
              className="h-8 px-2"
            >
              Next
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

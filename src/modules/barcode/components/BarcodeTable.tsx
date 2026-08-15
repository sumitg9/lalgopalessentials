"use client";

import * as React from "react";
import Link from "next/link";
import { Edit, Trash2, Printer, Star, CheckCircle2, XCircle } from "lucide-react";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BarcodeListItem } from "@/types/barcode.types";
import { formatCurrency } from "@/lib/utils";
import { TableSkeleton } from "@/components/ui/skeleton";
import { PermissionGate } from "@/components/auth/PermissionGate";

interface BarcodeTableProps {
  items: BarcodeListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  isLoading?: boolean;
  onPageChange: (newPage: number) => void;
  onPageSizeChange: (newSize: number) => void;
  onToggleStatus: (id: string, currentStatus: boolean) => void;
  onSetPrimary: (id: string) => void;
  onDelete: (id: string, code: string) => void;
  onPrintItem: (item: BarcodeListItem) => void;
}

export function BarcodeTable({
  items,
  total,
  page,
  pageSize,
  totalPages,
  isLoading = false,
  onPageChange,
  onPageSizeChange,
  onToggleStatus,
  onSetPrimary,
  onDelete,
  onPrintItem,
}: BarcodeTableProps) {
  if (isLoading) return <TableSkeleton rows={8} />;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card overflow-hidden shadow-xs">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40">
              <TableHead className="text-xs">Barcode Code</TableHead>
              <TableHead className="text-xs">Type</TableHead>
              <TableHead className="text-xs">Product & SKU</TableHead>
              <TableHead className="text-xs">Category</TableHead>
              <TableHead className="text-xs text-right">Selling Price</TableHead>
              <TableHead className="text-xs text-center">Primary</TableHead>
              <TableHead className="text-xs text-right">Status</TableHead>
              <TableHead className="text-xs text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-12 text-sm text-muted-foreground">
                  No barcode records found matching your filters.
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => (
                <TableRow key={item.id} className="hover:bg-muted/30 transition-colors">
                  <TableCell className="font-mono text-xs font-bold text-foreground">
                    {item.barcode}
                  </TableCell>
                  <TableCell className="text-xs">
                    <Badge variant="outline" className="font-mono text-[10px]">{item.type}</Badge>
                  </TableCell>
                  <TableCell className="font-semibold text-xs text-foreground">
                    <Link href={`/products/${item.productId}`} className="hover:text-emerald-600 transition-colors">
                      {item.productName}
                    </Link>
                    <span className="font-mono text-muted-foreground block text-[11px]">SKU: {item.sku}</span>
                  </TableCell>
                  <TableCell className="text-xs">{item.categoryName || "—"}</TableCell>
                  <TableCell className="text-xs text-right font-bold text-emerald-600">
                    {formatCurrency(item.sellingPrice)}
                  </TableCell>
                  <TableCell className="text-center">
                    {item.isPrimary ? (
                      <Badge variant="success" className="text-[10px] gap-1">
                        <Star className="h-3 w-3 fill-emerald-600" /> Primary
                      </Badge>
                    ) : (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onSetPrimary(item.id)}
                        className="h-6 px-1.5 text-[10px] text-muted-foreground hover:text-foreground"
                      >
                        Make Primary
                      </Button>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <Badge variant={item.isActive ? "success" : "destructive"}>
                      {item.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onPrintItem(item)}
                        className="h-7 px-2 text-[11px] gap-1 text-emerald-600 font-semibold"
                      >
                        <Printer className="h-3.5 w-3.5" /> Print
                      </Button>

                      <PermissionGate permission="barcode.update">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onToggleStatus(item.id, item.isActive)}
                          className="h-7 px-2 text-[11px]"
                        >
                          {item.isActive ? "Deactivate" : "Activate"}
                        </Button>
                      </PermissionGate>

                      <PermissionGate permission="barcode.delete">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onDelete(item.id, item.barcode)}
                          className="h-7 px-2 text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </PermissionGate>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-muted-foreground">
        <div>Total Barcodes: <strong className="text-foreground">{total}</strong></div>
        <div className="flex items-center gap-2">
          <span>Page <strong>{page}</strong> of <strong>{totalPages}</strong></span>
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)} className="h-8 px-2">Previous</Button>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)} className="h-8 px-2">Next</Button>
        </div>
      </div>
    </div>
  );
}

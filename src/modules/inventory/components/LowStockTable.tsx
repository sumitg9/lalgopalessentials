"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, SlidersHorizontal, Eye } from "lucide-react";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { StockStatusBadge } from "./StockStatusBadge";
import { InventoryListItem } from "@/types/inventory.types";
import { formatCurrency } from "@/lib/utils";

interface LowStockTableProps {
  items: InventoryListItem[];
  onOpenAdjust: (item: InventoryListItem) => void;
}

export function LowStockTable({ items, onOpenAdjust }: LowStockTableProps) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card overflow-hidden shadow-xs">
        <Table>
          <TableHeader>
            <TableRow className="bg-amber-500/10">
              <TableHead className="text-xs">Product & SKU</TableHead>
              <TableHead className="text-xs">Category</TableHead>
              <TableHead className="text-xs">Store</TableHead>
              <TableHead className="text-xs text-right">Available</TableHead>
              <TableHead className="text-xs text-right">Min Threshold</TableHead>
              <TableHead className="text-xs text-right">Reorder Qty</TableHead>
              <TableHead className="text-xs text-right">Est. Reorder Value</TableHead>
              <TableHead className="text-xs text-right">Status</TableHead>
              <TableHead className="text-xs text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-12 text-sm text-emerald-600 font-semibold">
                  🎉 Great! No products are currently below their minimum stock threshold.
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => {
                const reorderValue = item.reorderQuantity * item.averageCost;
                return (
                  <TableRow key={item.id} className="hover:bg-muted/30 transition-colors">
                    <TableCell className="font-semibold text-xs text-foreground">
                      {item.productName} <span className="font-mono text-muted-foreground ml-1">({item.sku})</span>
                    </TableCell>
                    <TableCell className="text-xs">{item.categoryName || "—"}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{item.storeName}</TableCell>
                    <TableCell className="text-xs text-right font-extrabold text-amber-600">
                      {item.availableQuantity} {item.unitName}
                    </TableCell>
                    <TableCell className="text-xs text-right font-medium text-foreground">
                      {item.minimumStock} {item.unitName}
                    </TableCell>
                    <TableCell className="text-xs text-right font-bold text-foreground">
                      {item.reorderQuantity} {item.unitName}
                    </TableCell>
                    <TableCell className="text-xs text-right font-bold font-mono text-foreground">
                      {formatCurrency(reorderValue)}
                    </TableCell>
                    <TableCell className="text-right">
                      <StockStatusBadge status={item.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onOpenAdjust(item)}
                          className="h-7 px-2 text-[11px] gap-1 text-emerald-600 font-semibold"
                        >
                          <SlidersHorizontal className="h-3 w-3" /> Adjust
                        </Button>
                        <Link href={`/products/${item.productId}`}>
                          <Button variant="ghost" size="sm" className="h-7 px-1.5 text-muted-foreground">
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                        </Link>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

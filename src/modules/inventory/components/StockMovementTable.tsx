"use client";

import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { StockMovementItem } from "@/types/inventory.types";
import { formatCurrency, formatDate } from "@/lib/utils";

interface StockMovementTableProps {
  items: StockMovementItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  isLoading?: boolean;
  onPageChange: (newPage: number) => void;
}

export function StockMovementTable({
  items,
  total,
  page,
  pageSize,
  totalPages,
  isLoading = false,
  onPageChange,
}: StockMovementTableProps) {
  if (isLoading) return <div className="p-8 text-center text-xs text-muted-foreground">Loading stock movements...</div>;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card overflow-hidden shadow-xs">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40">
              <TableHead className="text-xs">Date & Time</TableHead>
              <TableHead className="text-xs">Product & SKU</TableHead>
              <TableHead className="text-xs">Store</TableHead>
              <TableHead className="text-xs">Movement Type</TableHead>
              <TableHead className="text-xs text-right">Qty Change</TableHead>
              <TableHead className="text-xs text-right">Balance</TableHead>
              <TableHead className="text-xs text-right">Unit Cost</TableHead>
              <TableHead className="text-xs">Reason / Ref</TableHead>
              <TableHead className="text-xs text-right">User</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-12 text-sm text-muted-foreground">
                  No stock movement history found for the selected criteria.
                </TableCell>
              </TableRow>
            ) : (
              items.map((m) => {
                const isPositive = m.quantity > 0;
                return (
                  <TableRow key={m.id} className="hover:bg-muted/30 transition-colors">
                    <TableCell className="text-xs text-muted-foreground font-mono">
                      {formatDate(m.createdAt)}
                    </TableCell>
                    <TableCell className="font-semibold text-xs text-foreground">
                      {m.productName} <span className="font-mono text-muted-foreground ml-1">({m.sku})</span>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{m.storeName}</TableCell>
                    <TableCell className="text-xs">
                      <Badge variant={isPositive ? "success" : "destructive"}>
                        {m.typeLabel}
                      </Badge>
                    </TableCell>
                    <TableCell className={`text-xs text-right font-extrabold ${isPositive ? "text-emerald-600" : "text-red-500"}`}>
                      {isPositive ? `+${m.quantity}` : m.quantity}
                    </TableCell>
                    <TableCell className="text-xs text-right font-mono text-foreground">
                      {m.previousQuantity} → <strong className="text-emerald-600">{m.newQuantity}</strong>
                    </TableCell>
                    <TableCell className="text-xs text-right font-mono text-muted-foreground">
                      {formatCurrency(m.unitCost)}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground max-w-xs truncate">
                      {m.reason || m.referenceType || "—"}
                    </TableCell>
                    <TableCell className="text-xs text-right font-medium text-foreground">
                      {m.createdByName}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <div>Total Movements: <strong className="text-foreground">{total}</strong></div>
        <div className="flex items-center gap-2">
          <span>Page <strong>{page}</strong> of <strong>{totalPages}</strong></span>
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)} className="h-7 px-2">Previous</Button>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)} className="h-7 px-2">Next</Button>
        </div>
      </div>
    </div>
  );
}

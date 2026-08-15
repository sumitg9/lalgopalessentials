"use client";

import * as React from "react";
import { PackageCheck } from "lucide-react";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ComboListItem } from "@/types/promotions.types";
import { formatCurrency } from "@/lib/utils";

interface ComboDirectoryTableProps {
  items: ComboListItem[];
  isLoading?: boolean;
}

export function ComboDirectoryTable({ items, isLoading = false }: ComboDirectoryTableProps) {
  return (
    <div className="rounded-xl border bg-card overflow-hidden shadow-xs">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/40">
            <TableHead className="text-xs">Combo Name</TableHead>
            <TableHead className="text-xs">SKU</TableHead>
            <TableHead className="text-xs">Bundle Items</TableHead>
            <TableHead className="text-xs text-right">Combo Special Price</TableHead>
            <TableHead className="text-xs text-center">Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <TableRow key={i}>
                <TableCell colSpan={5} className="h-10 bg-muted/20 animate-pulse" />
              </TableRow>
            ))
          ) : items.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="text-center py-12 text-sm text-muted-foreground">
                No active or configured combo bundles found.
              </TableCell>
            </TableRow>
          ) : (
            items.map((item) => (
              <TableRow key={item.id} className="hover:bg-muted/30 transition-colors">
                <TableCell className="font-bold text-xs text-foreground flex items-center gap-1.5">
                  <PackageCheck className="h-3.5 w-3.5 text-emerald-600" /> {item.name}
                </TableCell>
                <TableCell className="text-xs font-mono text-muted-foreground">{item.sku}</TableCell>
                <TableCell className="text-xs space-y-0.5">
                  {item.items.map((it, idx) => (
                    <div key={idx} className="text-[11px]">
                      • {it.productName} <strong className="font-mono">x{it.quantity}</strong>
                    </div>
                  ))}
                </TableCell>
                <TableCell className="text-xs text-right font-extrabold text-emerald-600 font-mono">
                  {formatCurrency(item.price)}
                </TableCell>
                <TableCell className="text-center">
                  <Badge variant={item.isActive ? "success" : "secondary"}>
                    {item.isActive ? "ACTIVE" : "INACTIVE"}
                  </Badge>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}

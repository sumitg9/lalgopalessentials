"use client";

import * as React from "react";
import { Tag, Trash2, CheckCircle2, XCircle } from "lucide-react";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CouponListItem } from "@/types/promotions.types";
import { formatCurrency } from "@/lib/utils";
import { CenteredLoader } from "@/components/ui/loading-spinner";

interface CouponDirectoryTableProps {
  items: CouponListItem[];
  isLoading?: boolean;
}

export function CouponDirectoryTable({ items, isLoading = false }: CouponDirectoryTableProps) {
  return (
    <div className="rounded-xl border bg-card overflow-hidden shadow-xs">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/40">
            <TableHead className="text-xs">Coupon Code</TableHead>
            <TableHead className="text-xs">Discount Type</TableHead>
            <TableHead className="text-xs text-right">Value</TableHead>
            <TableHead className="text-xs text-right">Min Purchase</TableHead>
            <TableHead className="text-xs text-center">Usage Count / Limit</TableHead>
            <TableHead className="text-xs">Valid Until</TableHead>
            <TableHead className="text-xs text-center">Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={7} className="py-12">
                <CenteredLoader label="Loading promo coupons..." sublabel="Fetching active coupon vouchers from database" />
              </TableCell>
            </TableRow>
          ) : items.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center py-12 text-sm text-muted-foreground">
                No active or configured coupon codes found.
              </TableCell>
            </TableRow>
          ) : (
            items.map((item) => (
              <TableRow key={item.id} className="hover:bg-muted/30 transition-colors">
                <TableCell className="font-mono text-xs font-bold text-foreground flex items-center gap-1.5">
                  <Tag className="h-3.5 w-3.5 text-emerald-600" /> {item.code}
                </TableCell>
                <TableCell className="text-xs">
                  <Badge variant="outline" className="font-mono text-[10px]">{item.type}</Badge>
                </TableCell>
                <TableCell className="text-xs text-right font-extrabold text-emerald-600 font-mono">
                  {item.type === "PERCENTAGE" ? `${item.value}%` : formatCurrency(item.value)}
                </TableCell>
                <TableCell className="text-xs text-right font-mono">
                  {formatCurrency(item.minPurchase)}
                </TableCell>
                <TableCell className="text-xs text-center font-mono font-bold">
                  {item.usageCount} / {item.usageLimit || "∞"}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {new Date(item.endDate).toLocaleDateString("en-IN")}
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

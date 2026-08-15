"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight, Award } from "lucide-react";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LoyaltyTransactionItem } from "@/types/loyalty.types";

interface LoyaltyLedgerTableProps {
  items: LoyaltyTransactionItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  isLoading?: boolean;
  onPageChange: (newPage: number) => void;
}

export function LoyaltyLedgerTable({
  items,
  total,
  page,
  pageSize,
  totalPages,
  isLoading = false,
  onPageChange,
}: LoyaltyLedgerTableProps) {
  const getTypeBadge = (type: string) => {
    switch (type) {
      case "EARN":
        return <Badge variant="success">EARN</Badge>;
      case "REDEEM":
        return <Badge variant="warning">REDEEM</Badge>;
      case "REFUND_REVERSAL":
        return <Badge variant="destructive">REVERSAL</Badge>;
      case "ADJUSTMENT":
        return <Badge variant="outline">ADJUSTMENT</Badge>;
      default:
        return <Badge variant="secondary">{type}</Badge>;
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card overflow-hidden shadow-xs">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40">
              <TableHead className="text-xs">Date & Time</TableHead>
              <TableHead className="text-xs">Customer</TableHead>
              <TableHead className="text-xs text-center">Type</TableHead>
              <TableHead className="text-xs text-right">Points Change</TableHead>
              <TableHead className="text-xs text-right">Balance After</TableHead>
              <TableHead className="text-xs">Description</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell colSpan={6} className="h-10 bg-muted/20 animate-pulse" />
                </TableRow>
              ))
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-12 text-sm text-muted-foreground">
                  No loyalty ledger transactions recorded.
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => (
                <TableRow key={item.id} className="hover:bg-muted/30 transition-colors">
                  <TableCell className="text-xs text-muted-foreground">
                    {new Date(item.createdAt).toLocaleString("en-IN")}
                  </TableCell>
                  <TableCell className="text-xs font-bold text-foreground">{item.customerName}</TableCell>
                  <TableCell className="text-center">{getTypeBadge(item.type)}</TableCell>
                  <TableCell className={`text-xs text-right font-extrabold font-mono ${item.points > 0 ? "text-emerald-600" : "text-red-500"}`}>
                    {item.points > 0 ? `+${item.points}` : item.points}
                  </TableCell>
                  <TableCell className="text-xs text-right font-mono font-bold text-foreground">
                    {item.balanceAfter} pts
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground font-mono">{item.description || "—"}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
        <div>
          Showing page <strong>{page}</strong> of <strong>{totalPages}</strong> ({total} total ledger records)
        </div>
        <div className="flex items-center gap-1">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)} className="h-8 px-2">
            <ChevronLeft className="h-4 w-4" /> Previous
          </Button>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)} className="h-8 px-2">
            Next <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

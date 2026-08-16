"use client";

import * as React from "react";
import Link from "next/link";
import { Eye, ChevronLeft, ChevronRight } from "lucide-react";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { OrderListItem } from "@/types/orders.types";
import { formatCurrency } from "@/lib/utils";

interface OrderDirectoryTableProps {
  items: OrderListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  isLoading?: boolean;
  onPageChange: (newPage: number) => void;
}

export function OrderDirectoryTable({
  items,
  total,
  page,
  pageSize,
  totalPages,
  isLoading = false,
  onPageChange,
}: OrderDirectoryTableProps) {
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "COMPLETED":
        return <Badge variant="success">COMPLETED</Badge>;
      case "PENDING":
        return <Badge variant="warning">PENDING</Badge>;
      case "CANCELLED":
      case "VOIDED":
        return <Badge variant="destructive">{status}</Badge>;
      case "PARTIALLY_REFUNDED":
      case "REFUNDED":
        return <Badge variant="secondary">{status.replace("_", " ")}</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getPaymentStatusBadge = (status: string) => {
    switch (status) {
      case "PAID":
        return <Badge variant="success">PAID</Badge>;
      case "PARTIAL":
        return <Badge variant="warning">PARTIAL</Badge>;
      case "UNPAID":
        return <Badge variant="destructive">UNPAID</Badge>;
      case "REFUNDED":
      case "PARTIALLY_REFUNDED":
        return <Badge variant="outline">{status}</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card overflow-hidden shadow-xs">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40">
              <TableHead className="text-xs">Order Number</TableHead>
              <TableHead className="text-xs">Date & Time</TableHead>
              <TableHead className="text-xs">Source</TableHead>
              <TableHead className="text-xs">Customer</TableHead>
              <TableHead className="text-xs">Cashier</TableHead>
              <TableHead className="text-xs text-center">Items</TableHead>
              <TableHead className="text-xs text-right">Grand Total</TableHead>
              <TableHead className="text-xs text-center">Order Status</TableHead>
              <TableHead className="text-xs text-center">Payment Status</TableHead>
              <TableHead className="text-xs text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell colSpan={10} className="h-10 bg-muted/20 animate-pulse" />
                </TableRow>
              ))
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} className="text-center py-12 text-sm text-muted-foreground">
                  No orders found matching your search or filters.
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => (
                <TableRow key={item.id} className="hover:bg-muted/30 transition-colors">
                  <TableCell className="font-mono text-xs font-bold text-foreground">
                    <Link href={`/orders/${item.id}`} className="hover:text-emerald-600 transition-colors">
                      {item.orderNumber}
                    </Link>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {new Date(item.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                  </TableCell>
                  <TableCell className="text-xs">
                    <Badge variant="outline" className="font-mono text-[10px]">
                      {item.source} ({item.channel})
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs font-medium text-foreground">
                    {item.customerName}
                    {item.customerPhone && <span className="block text-[10px] font-mono text-muted-foreground">{item.customerPhone}</span>}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{item.cashierName}</TableCell>
                  <TableCell className="text-xs text-center font-bold">{item.itemCount}</TableCell>
                  <TableCell className="text-xs text-right font-extrabold text-emerald-600 font-mono">
                    {formatCurrency(item.total)}
                  </TableCell>
                  <TableCell className="text-center">{getStatusBadge(item.status)}</TableCell>
                  <TableCell className="text-center">{getPaymentStatusBadge(item.paymentStatus)}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" asChild className="h-7 px-2 text-[11px] gap-1 font-semibold text-emerald-600">
                      <Link href={`/orders/${item.id}`}>
                        <Eye className="h-3.5 w-3.5" /> View
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination Bar */}
      <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
        <div>
          Showing page <strong>{page}</strong> of <strong>{totalPages}</strong> ({total} total orders)
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="h-8 px-2"
          >
            <ChevronLeft className="h-4 w-4" /> Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className="h-8 px-2"
          >
            Next <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

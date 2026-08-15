"use client";

import * as React from "react";
import Link from "next/link";
import { Eye, ChevronLeft, ChevronRight } from "lucide-react";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CustomerListItem } from "@/types/customer.types";
import { formatCurrency } from "@/lib/utils";
import { formatPhoneDisplay } from "@/lib/phone-normalizer";
import { CenteredLoader } from "@/components/ui/loading-spinner";

interface CustomerDirectoryTableProps {
  items: CustomerListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  isLoading?: boolean;
  onPageChange: (newPage: number) => void;
}

export function CustomerDirectoryTable({
  items,
  total,
  page,
  pageSize,
  totalPages,
  isLoading = false,
  onPageChange,
}: CustomerDirectoryTableProps) {
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return <Badge variant="success">ACTIVE</Badge>;
      case "INACTIVE":
        return <Badge variant="secondary">INACTIVE</Badge>;
      case "BLOCKED":
        return <Badge variant="destructive">BLOCKED</Badge>;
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
              <TableHead className="text-xs">Customer Code</TableHead>
              <TableHead className="text-xs">Name</TableHead>
              <TableHead className="text-xs">Phone</TableHead>
              <TableHead className="text-xs">Email</TableHead>
              <TableHead className="text-xs">Type</TableHead>
              <TableHead className="text-xs text-center">Orders</TableHead>
              <TableHead className="text-xs text-right">Net Spend</TableHead>
              <TableHead className="text-xs">Last Purchase</TableHead>
              <TableHead className="text-xs text-center">Status</TableHead>
              <TableHead className="text-xs text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={10} className="py-12">
                  <CenteredLoader label="Loading customer profiles..." sublabel="Fetching customer directory from database" />
                </TableCell>
              </TableRow>
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} className="text-center py-12 text-sm text-muted-foreground">
                  No customer profiles found matching your search or filters.
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => (
                <TableRow key={item.id} className="hover:bg-muted/30 transition-colors">
                  <TableCell className="font-mono text-xs font-bold text-foreground">
                    <Link href={`/customers/${item.id}`} className="hover:text-emerald-600 transition-colors">
                      {item.customerCode}
                    </Link>
                  </TableCell>
                  <TableCell className="text-xs font-medium text-foreground">{item.name}</TableCell>
                  <TableCell className="text-xs font-mono text-muted-foreground">
                    {formatPhoneDisplay(item.phone)}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{item.email || "—"}</TableCell>
                  <TableCell className="text-xs">
                    <Badge variant="outline" className="font-mono text-[10px]">{item.customerType}</Badge>
                  </TableCell>
                  <TableCell className="text-xs text-center font-bold">{item.totalOrders}</TableCell>
                  <TableCell className="text-xs text-right font-extrabold text-emerald-600 font-mono">
                    {formatCurrency(item.netSpend)}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {item.lastPurchaseDate ? new Date(item.lastPurchaseDate).toLocaleDateString("en-IN") : "No orders yet"}
                  </TableCell>
                  <TableCell className="text-center">{getStatusBadge(item.status)}</TableCell>
                  <TableCell className="text-right">
                    <Link href={`/customers/${item.id}`}>
                      <Button variant="ghost" size="sm" className="h-7 px-2 text-[11px] gap-1 font-semibold text-emerald-600">
                        <Eye className="h-3.5 w-3.5" /> View Profile
                      </Button>
                    </Link>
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
          Showing page <strong>{page}</strong> of <strong>{totalPages}</strong> ({total} total customers)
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

"use client";

import * as React from "react";
import Link from "next/link";
import { Eye, Printer, Ban, Search, Filter } from "lucide-react";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { POSTransactionListItem } from "@/types/pos.types";
import { formatCurrency } from "@/lib/utils";
import { PermissionGate } from "@/components/auth/PermissionGate";

interface POSTransactionTableProps {
  items: POSTransactionListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  isLoading?: boolean;
  onPageChange: (newPage: number) => void;
  onSearchChange: (q: string) => void;
  onStatusChange: (status: string) => void;
  onVoidOrder: (orderId: string, reason: string) => Promise<void>;
  onReprintReceipt: (orderId: string) => void;
}

export function POSTransactionTable({
  items,
  total,
  page,
  pageSize,
  totalPages,
  isLoading = false,
  onPageChange,
  onSearchChange,
  onStatusChange,
  onVoidOrder,
  onReprintReceipt,
}: POSTransactionTableProps) {
  const [voidDialogOpen, setVoidDialogOpen] = React.useState(false);
  const [selectedOrderId, setSelectedOrderId] = React.useState<string | null>(null);
  const [voidReason, setVoidReason] = React.useState("");

  const handleOpenVoidModal = (orderId: string) => {
    setSelectedOrderId(orderId);
    setVoidReason("");
    setVoidDialogOpen(true);
  };

  const handleConfirmVoid = async () => {
    if (!selectedOrderId || !voidReason.trim()) return;
    await onVoidOrder(selectedOrderId, voidReason.trim());
    setVoidDialogOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Search & Status Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card p-4 rounded-xl border">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search receipt #, customer name, or cashier..."
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9 pr-4 h-9 text-xs"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
          <select
            onChange={(e) => onStatusChange(e.target.value)}
            className="h-9 rounded-lg border bg-background px-3 text-xs font-medium"
          >
            <option value="ALL">All Sales Statuses</option>
            <option value="COMPLETED">Completed</option>
            <option value="VOIDED">Voided</option>
          </select>
        </div>
      </div>

      {/* Transaction Directory Table */}
      <div className="rounded-xl border bg-card overflow-hidden shadow-xs">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40">
              <TableHead className="text-xs">Receipt #</TableHead>
              <TableHead className="text-xs">Date / Time</TableHead>
              <TableHead className="text-xs">Customer</TableHead>
              <TableHead className="text-xs">Cashier</TableHead>
              <TableHead className="text-xs text-center">Items</TableHead>
              <TableHead className="text-xs">Payment Method</TableHead>
              <TableHead className="text-xs text-right">Grand Total</TableHead>
              <TableHead className="text-xs text-center">Status</TableHead>
              <TableHead className="text-xs text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-12 text-sm text-muted-foreground">
                  No sales transaction records found matching your filters.
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => (
                <TableRow key={item.id} className="hover:bg-muted/30 transition-colors">
                  <TableCell className="font-mono text-xs font-bold text-foreground">
                    <Link href={`/pos/transactions/${item.id}`} className="hover:text-emerald-600 transition-colors">
                      {item.orderNumber}
                    </Link>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {new Date(item.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                  </TableCell>
                  <TableCell className="text-xs font-medium text-foreground">{item.customerName}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{item.cashierName}</TableCell>
                  <TableCell className="text-xs text-center font-bold">{item.itemCount}</TableCell>
                  <TableCell className="text-xs">
                    <div className="flex gap-1">
                      {item.paymentMethods.map((m) => (
                        <Badge key={m} variant="outline" className="text-[10px] font-mono">{m}</Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-right font-extrabold text-emerald-600 font-mono">
                    {formatCurrency(item.total)}
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge variant={item.status === "COMPLETED" ? "success" : "destructive"}>
                      {item.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        asChild
                        className="h-7 px-2 text-[11px] gap-1 text-emerald-600 font-semibold"
                      >
                        <Link href={`/pos/transactions/${item.id}`}>
                          <Eye className="h-3.5 w-3.5" /> View
                        </Link>
                      </Button>

                      <PermissionGate permission="pos.reprint_receipt">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onReprintReceipt(item.id)}
                          className="h-7 px-2 text-[11px] gap-1 text-emerald-600 font-semibold"
                        >
                          <Printer className="h-3.5 w-3.5" /> Receipt
                        </Button>
                      </PermissionGate>

                      <PermissionGate permission="pos.void">
                        {item.status !== "VOIDED" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenVoidModal(item.id)}
                            className="h-7 px-2 text-[11px] text-red-500 gap-1"
                          >
                            <Ban className="h-3.5 w-3.5" /> Void
                          </Button>
                        )}
                      </PermissionGate>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Void Reason Modal */}
      <Dialog open={voidDialogOpen} onOpenChange={setVoidDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-destructive flex items-center gap-2">
              <Ban className="h-5 w-5" /> Void Completed Sale Transaction
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3 text-xs pt-1">
            <p className="text-muted-foreground">
              Voiding a sale reverses physical inventory stock counts and marks the receipt as voided. This action is auditable and cannot be undone.
            </p>

            <div className="space-y-1">
              <label className="font-semibold text-foreground">Mandatory Reason for Voiding *</label>
              <Input
                type="text"
                placeholder="e.g. Customer cancelled order / Wrong items scanned"
                value={voidReason}
                onChange={(e) => setVoidReason(e.target.value)}
                className="h-9 text-xs"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setVoidDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={!voidReason.trim()}
                onClick={handleConfirmVoid}
                className="font-bold text-xs"
              >
                Confirm Void Sale
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

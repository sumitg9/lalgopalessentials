"use client";

import * as React from "react";
import { Search, Filter, Calendar } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { OrderSource, OrderStatus, PaymentStatus } from "@/types/prisma-enums";

interface OrderFiltersProps {
  onSearchChange: (q: string) => void;
  onSourceChange: (source: string) => void;
  onStatusChange: (status: string) => void;
  onPaymentStatusChange: (status: string) => void;
  onStartDateChange: (date: string) => void;
  onEndDateChange: (date: string) => void;
  onReset: () => void;
}

export function OrderFilters({
  onSearchChange,
  onSourceChange,
  onStatusChange,
  onPaymentStatusChange,
  onStartDateChange,
  onEndDateChange,
  onReset,
}: OrderFiltersProps) {
  return (
    <div className="bg-card p-4 rounded-xl border space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
        <div className="relative col-span-1 sm:col-span-2">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search order #, customer name, phone, cashier..."
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9 pr-4 h-9 text-xs"
          />
        </div>

        <div>
          <select
            onChange={(e) => onSourceChange(e.target.value)}
            className="h-9 w-full rounded-lg border bg-background px-3 text-xs font-medium"
          >
            <option value="ALL">All Sources</option>
            <option value="POS">POS</option>
            <option value="ONLINE">Online</option>
            <option value="PHONE">Phone</option>
            <option value="MANUAL">Manual</option>
          </select>
        </div>

        <div>
          <select
            onChange={(e) => onStatusChange(e.target.value)}
            className="h-9 w-full rounded-lg border bg-background px-3 text-xs font-medium"
          >
            <option value="ALL">All Order Statuses</option>
            <option value="COMPLETED">Completed</option>
            <option value="PENDING">Pending</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="VOIDED">Voided</option>
            <option value="PARTIALLY_REFUNDED">Partially Refunded</option>
            <option value="REFUNDED">Refunded</option>
          </select>
        </div>

        <div>
          <select
            onChange={(e) => onPaymentStatusChange(e.target.value)}
            className="h-9 w-full rounded-lg border bg-background px-3 text-xs font-medium"
          >
            <option value="ALL">All Payment Statuses</option>
            <option value="PAID">Paid</option>
            <option value="PARTIAL">Partially Paid</option>
            <option value="UNPAID">Unpaid</option>
            <option value="REFUNDED">Refunded</option>
          </select>
        </div>

        <div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onReset}
            className="h-9 w-full text-xs font-semibold"
          >
            Reset Filters
          </Button>
        </div>
      </div>
    </div>
  );
}

"use client";

import * as React from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface CustomerFiltersProps {
  onSearchChange: (q: string) => void;
  onStatusChange: (status: string) => void;
  onCustomerTypeChange: (type: string) => void;
  onReset: () => void;
}

export function CustomerFilters({
  onSearchChange,
  onStatusChange,
  onCustomerTypeChange,
  onReset,
}: CustomerFiltersProps) {
  return (
    <div className="bg-card p-4 rounded-xl border space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
        <div className="relative col-span-1 sm:col-span-2">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search code (CUS-000001), customer name, phone, email..."
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9 pr-4 h-9 text-xs"
          />
        </div>

        <div>
          <select
            onChange={(e) => onStatusChange(e.target.value)}
            className="h-9 w-full rounded-lg border bg-background px-3 text-xs font-medium"
          >
            <option value="ALL">All Customer Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="BLOCKED">Blocked</option>
          </select>
        </div>

        <div>
          <select
            onChange={(e) => onCustomerTypeChange(e.target.value)}
            className="h-9 w-full rounded-lg border bg-background px-3 text-xs font-medium"
          >
            <option value="ALL">All Types (Individual / Business)</option>
            <option value="INDIVIDUAL">Individual</option>
            <option value="BUSINESS">Business</option>
          </select>
        </div>
      </div>
    </div>
  );
}

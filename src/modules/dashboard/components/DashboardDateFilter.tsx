"use client";

import * as React from "react";
import { Calendar } from "lucide-react";
import { DateRangeFilter } from "@/types/dashboard";

interface DashboardDateFilterProps {
  value: DateRangeFilter;
  onChange: (value: DateRangeFilter) => void;
}

const OPTIONS: { label: string; value: DateRangeFilter }[] = [
  { label: "Today", value: "today" },
  { label: "Yesterday", value: "yesterday" },
  { label: "Last 7 Days", value: "last_7_days" },
  { label: "Last 30 Days", value: "last_30_days" },
  { label: "This Month", value: "this_month" },
  { label: "Last Month", value: "last_month" },
  { label: "This Year", value: "this_year" },
];

export function DashboardDateFilter({ value, onChange }: DashboardDateFilterProps) {
  return (
    <div className="flex items-center gap-2 rounded-lg border bg-card px-3 py-1.5 shadow-sm">
      <Calendar className="h-4 w-4 text-emerald-600 shrink-0" />
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as DateRangeFilter)}
        className="bg-transparent text-xs font-semibold text-foreground focus:outline-none cursor-pointer"
      >
        {OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value} className="bg-card text-foreground">
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

"use client";

import * as React from "react";
import { Search, Filter, RotateCcw, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { BarcodeFilterParams } from "@/types/barcode.types";
import { BarcodeType } from "@/types/prisma-enums";

interface BarcodeFiltersProps {
  filters: BarcodeFilterParams;
  categories: { id: string; name: string }[];
  brands: { id: string; name: string }[];
  onChange: (filters: BarcodeFilterParams) => void;
  onReset: () => void;
}

export function BarcodeFilters({
  filters,
  categories,
  brands,
  onChange,
  onReset,
}: BarcodeFiltersProps) {
  const [showAdvanced, setShowAdvanced] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState(filters.search || "");

  React.useEffect(() => {
    const handler = setTimeout(() => {
      if (searchTerm !== (filters.search || "")) {
        onChange({ ...filters, search: searchTerm, page: 1 });
      }
    }, 400);

    return () => clearTimeout(handler);
  }, [searchTerm]);

  return (
    <div className="space-y-3 bg-card p-4 rounded-xl border">
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search barcode string, product title, or SKU..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 pr-8 h-9 text-xs font-mono"
          />
          {searchTerm && (
            <button
              onClick={() => {
                setSearchTerm("");
                onChange({ ...filters, search: "", page: 1 });
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="gap-1.5 text-xs h-9"
          >
            <Filter className="h-3.5 w-3.5 text-emerald-600" />
            <span>Advanced Filters</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearchTerm("");
              onReset();
            }}
            className="gap-1.5 text-xs h-9 text-muted-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </Button>
        </div>
      </div>

      {showAdvanced && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t text-xs animate-in fade-in-0">
          <div className="space-y-1">
            <label className="font-semibold text-muted-foreground">Barcode Format</label>
            <select
              value={filters.type || "ALL"}
              onChange={(e) => onChange({ ...filters, type: e.target.value as BarcodeType | "ALL", page: 1 })}
              className="w-full h-8 rounded-lg border bg-background px-2 text-xs text-foreground focus:outline-none"
            >
              <option value="ALL">All Formats</option>
              <option value="EAN13">EAN-13 (Standard Retail)</option>
              <option value="EAN8">EAN-8</option>
              <option value="UPC_A">UPC-A</option>
              <option value="CODE128">Code 128</option>
              <option value="CODE39">Code 39</option>
              <option value="QR_CODE">QR Code</option>
              <option value="INTERNAL">Internal Store Code</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-muted-foreground">Category</label>
            <select
              value={filters.categoryId || ""}
              onChange={(e) => onChange({ ...filters, categoryId: e.target.value || undefined, page: 1 })}
              className="w-full h-8 rounded-lg border bg-background px-2 text-xs text-foreground focus:outline-none"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-muted-foreground">Brand</label>
            <select
              value={filters.brandId || ""}
              onChange={(e) => onChange({ ...filters, brandId: e.target.value || undefined, page: 1 })}
              className="w-full h-8 rounded-lg border bg-background px-2 text-xs text-foreground focus:outline-none"
            >
              <option value="">All Brands</option>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-4 pt-4">
            <label className="flex items-center gap-1.5 cursor-pointer font-medium">
              <input
                type="checkbox"
                checked={filters.isPrimary || false}
                onChange={(e) => onChange({ ...filters, isPrimary: e.target.checked || undefined, page: 1 })}
                className="rounded border-muted text-emerald-600"
              />
              <span>Primary Only</span>
            </label>
          </div>
        </div>
      )}
    </div>
  );
}

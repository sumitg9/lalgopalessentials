"use client";

import * as React from "react";
import { Search, Filter, RotateCcw, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { InventoryFilterParams, StockStatus } from "@/types/inventory.types";

interface InventoryFiltersProps {
  filters: InventoryFilterParams;
  categories: { id: string; name: string }[];
  brands: { id: string; name: string }[];
  onChange: (filters: InventoryFilterParams) => void;
  onReset: () => void;
}

export function InventoryFilters({
  filters,
  categories,
  brands,
  onChange,
  onReset,
}: InventoryFiltersProps) {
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
            placeholder="Search stock by product name, SKU, or barcode..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 pr-8 h-9 text-xs"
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
            <span>Filters</span>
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

          <div className="space-y-1">
            <label className="font-semibold text-muted-foreground">Stock Status</label>
            <select
              value={filters.stockStatus || "ALL"}
              onChange={(e) => onChange({ ...filters, stockStatus: e.target.value as StockStatus | "ALL", page: 1 })}
              className="w-full h-8 rounded-lg border bg-background px-2 text-xs text-foreground focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="IN_STOCK">In Stock</option>
              <option value="LOW_STOCK">Low Stock</option>
              <option value="CRITICAL">Critical Stock</option>
              <option value="OUT_OF_STOCK">Out of Stock</option>
              <option value="NEGATIVE">Negative Stock</option>
            </select>
          </div>

          <div className="flex items-center gap-4 pt-4">
            <label className="flex items-center gap-1.5 cursor-pointer font-medium">
              <input
                type="checkbox"
                checked={filters.hasReserved || false}
                onChange={(e) => onChange({ ...filters, hasReserved: e.target.checked || undefined, page: 1 })}
                className="rounded border-muted text-emerald-600"
              />
              <span>Reserved Stock</span>
            </label>

            <label className="flex items-center gap-1.5 cursor-pointer font-medium text-destructive">
              <input
                type="checkbox"
                checked={filters.isNegative || false}
                onChange={(e) => onChange({ ...filters, isNegative: e.target.checked || undefined, page: 1 })}
                className="rounded border-muted text-destructive"
              />
              <span>Negative Stock</span>
            </label>
          </div>
        </div>
      )}
    </div>
  );
}

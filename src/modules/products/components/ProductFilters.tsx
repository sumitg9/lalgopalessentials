"use client";

import * as React from "react";
import { Search, Filter, RotateCcw, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ProductFilterParams } from "@/types/product.types";

interface ProductFiltersProps {
  filters: ProductFilterParams;
  categories: { id: string; name: string }[];
  brands: { id: string; name: string }[];
  units: { id: string; shortName: string }[];
  onChange: (filters: ProductFilterParams) => void;
  onReset: () => void;
}

export function ProductFilters({
  filters,
  categories,
  brands,
  units,
  onChange,
  onReset,
}: ProductFiltersProps) {
  const [showAdvanced, setShowAdvanced] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState(filters.search || "");

  // Sync internal search term when external filters change (e.g. from URL query or Reset)
  React.useEffect(() => {
    setSearchTerm(filters.search || "");
  }, [filters.search]);

  // Debounced search handling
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
      {/* Top Search & Primary Filters */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search product name, SKU, or barcode... (Server side debounced)"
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

      {/* Advanced Filters Panel */}
      {showAdvanced && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-3 border-t text-xs animate-in fade-in-0">
          {/* Category Filter */}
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

          {/* Brand Filter */}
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

          {/* Unit Filter */}
          <div className="space-y-1">
            <label className="font-semibold text-muted-foreground">Unit</label>
            <select
              value={filters.unitId || ""}
              onChange={(e) => onChange({ ...filters, unitId: e.target.value || undefined, page: 1 })}
              className="w-full h-8 rounded-lg border bg-background px-2 text-xs text-foreground focus:outline-none"
            >
              <option value="">All Units</option>
              {units.map((u) => (
                <option key={u.id} value={u.id}>{u.shortName}</option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div className="space-y-1">
            <label className="font-semibold text-muted-foreground">Status</label>
            <select
              value={filters.status || "all"}
              onChange={(e) => onChange({ ...filters, status: e.target.value as any, page: 1 })}
              className="w-full h-8 rounded-lg border bg-background px-2 text-xs text-foreground focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>
          </div>

          {/* Price Range Filter */}
          <div className="space-y-1">
            <label className="font-semibold text-muted-foreground">Max Price (₹)</label>
            <Input
              type="number"
              placeholder="e.g. 1000"
              value={filters.maxPrice || ""}
              onChange={(e) => onChange({ ...filters, maxPrice: e.target.value ? Number(e.target.value) : undefined, page: 1 })}
              className="h-8 text-xs"
            />
          </div>
        </div>
      )}
    </div>
  );
}

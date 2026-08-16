"use client";

import * as React from "react";
import { Search, SlidersHorizontal, ArrowUpDown, X, Sparkles } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface CatalogHeaderProps {
  totalResults: number;
  searchQuery: string;
  sortBy: "featured" | "price_asc" | "price_desc" | "newest";
  selectedCategoryName?: string;
  selectedBrandName?: string;
  inStockOnly: boolean;
  onSaleOnly: boolean;
  minPrice?: number;
  maxPrice?: number;
  onSearchChange: (q: string) => void;
  onSortChange: (sort: "featured" | "price_asc" | "price_desc" | "newest") => void;
  onRemoveFilter: (key: string) => void;
  onToggleMobileFilters: () => void;
}

export function CatalogHeader({
  totalResults,
  searchQuery,
  sortBy,
  selectedCategoryName,
  selectedBrandName,
  inStockOnly,
  onSaleOnly,
  minPrice,
  maxPrice,
  onSearchChange,
  onSortChange,
  onRemoveFilter,
  onToggleMobileFilters,
}: CatalogHeaderProps) {
  const [localSearch, setLocalSearch] = React.useState(searchQuery);

  // Debounced search trigger
  React.useEffect(() => {
    const handler = setTimeout(() => {
      onSearchChange(localSearch);
    }, 300);
    return () => clearTimeout(handler);
  }, [localSearch, onSearchChange]);

  const activeChips: { key: string; label: string }[] = [];
  if (selectedCategoryName) activeChips.push({ key: "category", label: `Category: ${selectedCategoryName}` });
  if (selectedBrandName) activeChips.push({ key: "brand", label: `Brand: ${selectedBrandName}` });
  if (inStockOnly) activeChips.push({ key: "inStock", label: "In Stock" });
  if (onSaleOnly) activeChips.push({ key: "onSale", label: "On Sale" });
  if (minPrice !== undefined || maxPrice !== undefined) {
    activeChips.push({
      key: "price",
      label: `₹${minPrice || 0} - ₹${maxPrice || "Max"}`,
    });
  }
  if (searchQuery) activeChips.push({ key: "search", label: `Search: "${searchQuery}"` });

  return (
    <div className="space-y-4">
      {/* Top Search & Sort Row */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        {/* Live Search Input */}
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            type="text"
            placeholder="Search groceries, staples, dairy, snacks, brands, barcodes..."
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            className="pl-10 h-10 bg-slate-50 border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:ring-emerald-500 rounded-xl"
          />
          {localSearch && (
            <button
              type="button"
              onClick={() => setLocalSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Sort Dropdown & Mobile Filter Button */}
        <div className="flex items-center gap-2">
          {/* Mobile Filter Toggle */}
          <Button
            type="button"
            variant="outline"
            onClick={onToggleMobileFilters}
            className="lg:hidden border-slate-200 bg-white text-slate-700 h-10 px-3 text-xs gap-1.5 rounded-xl shadow-xs"
          >
            <SlidersHorizontal className="h-4 w-4 text-emerald-600" />
            <span>Filters</span>
          </Button>

          {/* Sort Selector */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 h-10 shadow-xs">
            <ArrowUpDown className="h-3.5 w-3.5 text-slate-500 shrink-0" />
            <select
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as any)}
              className="bg-transparent text-xs font-semibold text-slate-700 outline-none cursor-pointer pr-2"
            >
              <option value="featured" className="bg-white text-slate-800">Featured</option>
              <option value="price_asc" className="bg-white text-slate-800">Price: Low to High</option>
              <option value="price_desc" className="bg-white text-slate-800">Price: High to Low</option>
              <option value="newest" className="bg-white text-slate-800">Newest Arrivals</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results Count & Active Filter Chips */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
        <div className="text-slate-600 font-medium">
          Showing <strong className="text-slate-900">{totalResults}</strong> essential products
        </div>

        {activeChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {activeChips.map((chip) => (
              <span
                key={chip.key}
                className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800"
              >
                <span>{chip.label}</span>
                <button
                  type="button"
                  onClick={() => {
                    if (chip.key === "search") setLocalSearch("");
                    onRemoveFilter(chip.key);
                  }}
                  className="hover:text-emerald-950"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

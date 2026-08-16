"use client";

import * as React from "react";
import { Filter, X, Check, RotateCcw, Tag, ShieldCheck } from "lucide-react";
import { CategoryFacetDto, BrandFacetDto } from "@/types/portal.types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface CatalogFiltersSidebarProps {
  categories: CategoryFacetDto[];
  brands: BrandFacetDto[];
  selectedCategoryId?: string;
  selectedBrandId?: string;
  inStockOnly: boolean;
  onSaleOnly: boolean;
  minPrice?: number;
  maxPrice?: number;
  onFilterChange: (filters: {
    categoryId?: string;
    brandId?: string;
    inStockOnly: boolean;
    onSaleOnly: boolean;
    minPrice?: number;
    maxPrice?: number;
  }) => void;
  onReset: () => void;
}

export function CatalogFiltersSidebar({
  categories,
  brands,
  selectedCategoryId,
  selectedBrandId,
  inStockOnly,
  onSaleOnly,
  minPrice,
  maxPrice,
  onFilterChange,
  onReset,
}: CatalogFiltersSidebarProps) {
  const [minInput, setMinInput] = React.useState<string>(minPrice ? String(minPrice) : "");
  const [maxInput, setMaxInput] = React.useState<string>(maxPrice ? String(maxPrice) : "");

  const handleApplyPrice = (e: React.FormEvent) => {
    e.preventDefault();
    onFilterChange({
      categoryId: selectedCategoryId,
      brandId: selectedBrandId,
      inStockOnly,
      onSaleOnly,
      minPrice: minInput ? Number(minInput) : undefined,
      maxPrice: maxInput ? Number(maxInput) : undefined,
    });
  };

  const hasActiveFilters = Boolean(
    selectedCategoryId || selectedBrandId || inStockOnly || onSaleOnly || minPrice || maxPrice
  );

  return (
    <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-xs">
      {/* Header & Reset Button */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-emerald-600" />
          <h2 className="text-sm font-bold tracking-tight text-slate-900">Filter Products</h2>
        </div>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:text-rose-700 transition-colors"
          >
            <RotateCcw className="h-3 w-3" /> Reset
          </button>
        )}
      </div>

      {/* Quick Toggles: In-Stock & On-Sale */}
      <div className="space-y-2">
        <label
          className={`flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer ${
            inStockOnly
              ? "bg-emerald-50 border-emerald-300 text-emerald-800 font-semibold"
              : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
          }`}
        >
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span className="text-xs">In Stock Only</span>
          </div>
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) =>
              onFilterChange({
                categoryId: selectedCategoryId,
                brandId: selectedBrandId,
                inStockOnly: e.target.checked,
                onSaleOnly,
                minPrice,
                maxPrice,
              })
            }
            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4"
          />
        </label>

        <label
          className={`flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer ${
            onSaleOnly
              ? "bg-emerald-50 border-emerald-300 text-emerald-800 font-semibold"
              : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
          }`}
        >
          <div className="flex items-center gap-2">
            <Tag className="h-4 w-4 text-emerald-600" />
            <span className="text-xs">Offers & Discounts</span>
          </div>
          <input
            type="checkbox"
            checked={onSaleOnly}
            onChange={(e) =>
              onFilterChange({
                categoryId: selectedCategoryId,
                brandId: selectedBrandId,
                inStockOnly,
                onSaleOnly: e.target.checked,
                minPrice,
                maxPrice,
              })
            }
            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4"
          />
        </label>
      </div>

      {/* Categories Accordion / List */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Categories</h3>
        <div className="max-h-48 space-y-1 overflow-y-auto pr-1">
          <button
            type="button"
            onClick={() =>
              onFilterChange({
                categoryId: undefined,
                brandId: selectedBrandId,
                inStockOnly,
                onSaleOnly,
                minPrice,
                maxPrice,
              })
            }
            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              !selectedCategoryId
                ? "bg-emerald-600 text-white font-bold shadow-xs"
                : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <span>All Categories</span>
          </button>
          {categories.map((cat) => {
            const isSelected = selectedCategoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  onFilterChange({
                    categoryId: isSelected ? undefined : cat.id,
                    brandId: selectedBrandId,
                    inStockOnly,
                    onSaleOnly,
                    minPrice,
                    maxPrice,
                  })
                }
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  isSelected
                    ? "bg-emerald-600 text-white font-bold shadow-xs"
                    : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <span className="truncate">{cat.name}</span>
                <span
                  className={`ml-2 rounded-full px-1.5 py-0.2 text-[10px] ${
                    isSelected ? "bg-emerald-700 text-emerald-100" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {cat.productCount}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Brands List */}
      {brands.length > 0 && (
        <div className="space-y-2.5 pt-2 border-t border-slate-200">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Brands</h3>
          <div className="max-h-40 space-y-1 overflow-y-auto pr-1">
            {brands.map((brand) => {
              const isSelected = selectedBrandId === brand.id;
              return (
                <button
                  key={brand.id}
                  type="button"
                  onClick={() =>
                    onFilterChange({
                      categoryId: selectedCategoryId,
                      brandId: isSelected ? undefined : brand.id,
                      inStockOnly,
                      onSaleOnly,
                      minPrice,
                      maxPrice,
                    })
                  }
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    isSelected
                      ? "bg-emerald-600 text-white font-bold shadow-xs"
                      : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <span className="truncate">{brand.name}</span>
                  <span
                    className={`ml-2 rounded-full px-1.5 py-0.2 text-[10px] ${
                      isSelected ? "bg-emerald-700 text-emerald-100" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {brand.productCount}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Price Range Filter */}
      <div className="space-y-2.5 pt-2 border-t border-slate-200">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Price Range (₹)</h3>
        <form onSubmit={handleApplyPrice} className="space-y-2">
          <div className="flex items-center gap-2">
            <Input
              type="number"
              placeholder="Min"
              value={minInput}
              onChange={(e) => setMinInput(e.target.value)}
              className="h-8 bg-white border-slate-300 text-xs px-2 text-slate-900 shadow-xs"
            />
            <span className="text-slate-400 text-xs">-</span>
            <Input
              type="number"
              placeholder="Max"
              value={maxInput}
              onChange={(e) => setMaxInput(e.target.value)}
              className="h-8 bg-white border-slate-300 text-xs px-2 text-slate-900 shadow-xs"
            />
          </div>
          <Button type="submit" variant="emerald" size="sm" className="w-full h-8 text-xs font-bold shadow-xs text-white">
            Apply Price
          </Button>
        </form>
      </div>
    </div>
  );
}

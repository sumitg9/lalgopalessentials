"use client";

import * as React from "react";
import { Search, Package, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";

export interface POSGridProduct {
  id: string;
  name: string;
  sku: string;
  sellingPrice: number;
  mrp: number;
  taxRate: number;
  unitName: string;
  decimalAllowed: boolean;
  availableStock: number;
  allowNegativeStock: boolean;
  categoryId?: string;
  categoryName?: string;
  imageUrl?: string;
}

interface POSProductGridProps {
  products: POSGridProduct[];
  categories: { id: string; name: string }[];
  selectedCategoryId: string;
  searchQuery: string;
  isLoading?: boolean;
  onSearchChange: (query: string) => void;
  onSelectCategory: (categoryId: string) => void;
  onSelectProduct: (product: POSGridProduct) => void;
}

export function POSProductGrid({
  products,
  categories,
  selectedCategoryId,
  searchQuery,
  isLoading = false,
  onSearchChange,
  onSelectCategory,
  onSelectProduct,
}: POSProductGridProps) {
  return (
    <div className="flex flex-col h-full space-y-3">
      {/* Category Pills Navigation */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs shrink-0 no-scrollbar">
        <button
          onClick={() => onSelectCategory("ALL")}
          className={`px-3 py-1.5 rounded-xl font-semibold whitespace-nowrap transition-colors ${
            selectedCategoryId === "ALL"
              ? "bg-emerald-600 text-white shadow-xs"
              : "bg-card border text-muted-foreground hover:text-foreground"
          }`}
        >
          All Items
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => onSelectCategory(cat.id)}
            className={`px-3 py-1.5 rounded-xl font-semibold whitespace-nowrap transition-colors ${
              selectedCategoryId === cat.id
                ? "bg-emerald-600 text-white shadow-xs"
                : "bg-card border text-muted-foreground hover:text-foreground"
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Products Grid Container */}
      <div className="flex-1 overflow-y-auto pr-1">
        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-32 rounded-xl bg-card border animate-pulse p-3 space-y-2">
                <div className="h-4 w-3/4 bg-muted rounded" />
                <div className="h-3 w-1/2 bg-muted rounded" />
                <div className="h-5 w-1/3 bg-muted rounded mt-4" />
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="h-48 flex flex-col items-center justify-center text-center p-6 text-muted-foreground space-y-1 bg-card rounded-xl border">
            <Package className="h-8 w-8 text-muted-foreground/60" />
            <p className="text-xs font-semibold text-foreground">No matching products found.</p>
            <p className="text-[11px] text-muted-foreground">Try adjusting your search terms or category filter.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {products.map((product) => (
              <button
                key={product.id}
                onClick={() => onSelectProduct(product)}
                className="group text-left bg-card hover:border-emerald-500/50 p-3 rounded-xl border transition-all duration-150 flex flex-col justify-between shadow-2xs hover:shadow-md relative overflow-hidden"
              >
                <div className="space-y-1">
                  <div className="flex items-start justify-between gap-1">
                    <h4 className="font-bold text-xs text-foreground line-clamp-2 leading-tight group-hover:text-emerald-600 transition-colors">
                      {product.name}
                    </h4>
                  </div>
                  <p className="text-[10px] font-mono text-muted-foreground">SKU: {product.sku}</p>
                </div>

                <div className="pt-3 flex items-end justify-between">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold text-emerald-600">
                        {formatCurrency(product.sellingPrice)}
                      </span>
                      {product.mrp > product.sellingPrice && (
                        <span className="text-[9px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-1 rounded">
                          {Math.round(((product.mrp - product.sellingPrice) / product.mrp) * 100)}% OFF
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      {product.mrp > product.sellingPrice && (
                        <span className="text-[10px] text-muted-foreground line-through">
                          {formatCurrency(product.mrp)}
                        </span>
                      )}
                      <span className="text-[10px] text-muted-foreground">per {product.unitName}</span>
                    </div>
                  </div>

                  <Badge
                    variant={product.availableStock <= 0 ? "destructive" : "outline"}
                    className="text-[9px] px-1.5 py-0 font-mono"
                  >
                    {product.availableStock <= 0 ? "Out of Stock" : `Stock: ${product.availableStock}`}
                  </Badge>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

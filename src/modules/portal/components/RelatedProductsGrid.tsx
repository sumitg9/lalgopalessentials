"use client";

import * as React from "react";
import Link from "next/link";
import { Sparkles, ArrowRight } from "lucide-react";
import { CustomerCatalogProductDto } from "@/types/portal.types";
import { CustomerProductCard } from "./CustomerProductCard";

interface RelatedProductsGridProps {
  products: CustomerCatalogProductDto[];
}

export function RelatedProductsGrid({ products }: RelatedProductsGridProps) {
  if (!products || products.length === 0) return null;

  return (
    <div className="space-y-4 pt-6 border-t border-slate-200">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-emerald-600" />
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">Related Products You May Like</h2>
        </div>
        <Link
          href="/shop"
          className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
        >
          View All <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {products.map((p) => (
          <CustomerProductCard key={p.id} product={p} />
        ))}
      </div>
    </div>
  );
}

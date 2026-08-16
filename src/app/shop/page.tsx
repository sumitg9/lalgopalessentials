"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { ShoppingBag, Loader2, Sparkles, AlertCircle, ChevronLeft, ChevronRight, X } from "lucide-react";
import { CustomerCatalogResult, CustomerCatalogProductDto } from "@/types/portal.types";
import { getCustomerProductsAction } from "@/modules/portal/actions/customer-catalog.actions";
import { CustomerProductCard } from "@/modules/portal/components/CustomerProductCard";
import { CatalogFiltersSidebar } from "@/modules/portal/components/CatalogFiltersSidebar";
import { CatalogHeader } from "@/modules/portal/components/CatalogHeader";
import { CustomerChatbotWidget } from "@/modules/portal/components/CustomerChatbotWidget";
import { CustomerPortalHeader } from "@/modules/portal/components/CustomerPortalHeader";
import { Button } from "@/components/ui/button";

export default function ShopPage() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") || undefined;
  const initialSearch = searchParams.get("q") || "";

  const [products, setProducts] = React.useState<CustomerCatalogProductDto[]>([]);
  const [facets, setFacets] = React.useState<CustomerCatalogResult["facets"]>({
    categories: [],
    brands: [],
    priceRange: { min: 0, max: 10000 },
  });
  const [total, setTotal] = React.useState(0);
  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(1);
  const [isLoading, setIsLoading] = React.useState(true);

  // Filters State
  const [search, setSearch] = React.useState(initialSearch);
  const [selectedCategoryId, setSelectedCategoryId] = React.useState<string | undefined>(initialCategory);
  const [selectedBrandId, setSelectedBrandId] = React.useState<string | undefined>(undefined);
  const [inStockOnly, setInStockOnly] = React.useState(false);
  const [onSaleOnly, setOnSaleOnly] = React.useState(false);
  const [minPrice, setMinPrice] = React.useState<number | undefined>(undefined);
  const [maxPrice, setMaxPrice] = React.useState<number | undefined>(undefined);
  const [sortBy, setSortBy] = React.useState<"featured" | "price_asc" | "price_desc" | "newest">("featured");

  // Mobile Filter Drawer State
  const [mobileFiltersOpen, setMobileFiltersOpen] = React.useState(false);

  // Fetch Catalog Data
  const loadProducts = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await getCustomerProductsAction({
        search,
        categoryId: selectedCategoryId,
        brandId: selectedBrandId,
        inStockOnly,
        onSaleOnly,
        minPrice,
        maxPrice,
        sortBy,
        page,
        limit: 16,
      });

      if (res.success && res.data) {
        setProducts(res.data.products);
        setFacets(res.data.facets);
        setTotal(res.data.total);
        setTotalPages(res.data.totalPages);
      }
    } catch (err) {
      console.error("Failed to load catalog:", err);
    } finally {
      setIsLoading(false);
    }
  }, [search, selectedCategoryId, selectedBrandId, inStockOnly, onSaleOnly, minPrice, maxPrice, sortBy, page]);

  React.useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const handleFilterChange = (filters: {
    categoryId?: string;
    brandId?: string;
    inStockOnly: boolean;
    onSaleOnly: boolean;
    minPrice?: number;
    maxPrice?: number;
  }) => {
    setSelectedCategoryId(filters.categoryId);
    setSelectedBrandId(filters.brandId);
    setInStockOnly(filters.inStockOnly);
    setOnSaleOnly(filters.onSaleOnly);
    setMinPrice(filters.minPrice);
    setMaxPrice(filters.maxPrice);
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearch("");
    setSelectedCategoryId(undefined);
    setSelectedBrandId(undefined);
    setInStockOnly(false);
    setOnSaleOnly(false);
    setMinPrice(undefined);
    setMaxPrice(undefined);
    setSortBy("featured");
    setPage(1);
  };

  const handleRemoveFilter = (key: string) => {
    if (key === "category") setSelectedCategoryId(undefined);
    if (key === "brand") setSelectedBrandId(undefined);
    if (key === "inStock") setInStockOnly(false);
    if (key === "onSale") setOnSaleOnly(false);
    if (key === "price") {
      setMinPrice(undefined);
      setMaxPrice(undefined);
    }
    if (key === "search") setSearch("");
    setPage(1);
  };

  const selectedCategoryName = facets.categories.find((c) => c.id === selectedCategoryId)?.name;
  const selectedBrandName = facets.brands.find((b) => b.id === selectedBrandId)?.name;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col pb-16">
      <CustomerPortalHeader />

      <main className="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-6 space-y-6 flex-1">
        {/* Category Hero / Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-600 via-emerald-700 to-teal-700 p-6 md:p-8 text-white shadow-md">
          <div className="relative z-10 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-100 uppercase tracking-wider">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Siliguri Online Supermarket</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Explore Fresh Groceries & Daily Essentials
            </h1>
            <p className="text-xs sm:text-sm text-emerald-50 max-w-xl">
              Farm-fresh produce, pantry staples, dairy, snacks, and daily household essentials delivered to your doorstep in Siliguri.
            </p>
          </div>
        </div>

        {/* Main Catalog Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Desktop Sidebar Filters */}
        <aside className="hidden lg:block lg:col-span-1 sticky top-20">
          <CatalogFiltersSidebar
            categories={facets.categories}
            brands={facets.brands}
            selectedCategoryId={selectedCategoryId}
            selectedBrandId={selectedBrandId}
            inStockOnly={inStockOnly}
            onSaleOnly={onSaleOnly}
            minPrice={minPrice}
            maxPrice={maxPrice}
            onFilterChange={handleFilterChange}
            onReset={handleResetFilters}
          />
        </aside>

        {/* Product Grid Area */}
        <div className="lg:col-span-3 space-y-6">
          <CatalogHeader
            totalResults={total}
            searchQuery={search}
            sortBy={sortBy}
            selectedCategoryName={selectedCategoryName}
            selectedBrandName={selectedBrandName}
            inStockOnly={inStockOnly}
            onSaleOnly={onSaleOnly}
            minPrice={minPrice}
            maxPrice={maxPrice}
            onSearchChange={(q) => {
              setSearch(q);
              setPage(1);
            }}
            onSortChange={(sort) => {
              setSortBy(sort);
              setPage(1);
            }}
            onRemoveFilter={handleRemoveFilter}
            onToggleMobileFilters={() => setMobileFiltersOpen(true)}
          />

          {/* Loading Indicator */}
          {isLoading ? (
            <div className="p-16 text-center text-slate-800">
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-emerald-600 mb-3" />
              <p className="text-xs font-semibold text-slate-500">Loading catalog items...</p>
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-slate-800 shadow-xs">
              <ShoppingBag className="mx-auto h-12 w-12 text-slate-400 mb-3" />
              <h3 className="text-base font-bold text-slate-900">No Matching Products Found</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                We couldn&apos;t find any products matching your current search or filter criteria.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={handleResetFilters}
                className="mt-4 border-slate-300 text-xs text-slate-700 bg-white hover:bg-slate-50 shadow-xs"
              >
                Clear All Filters
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5">
              {products.map((product) => (
                <CustomerProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1 || isLoading}
                className="h-9 px-3 border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-40 text-xs gap-1 shadow-xs"
              >
                <ChevronLeft className="h-4 w-4" /> Previous
              </Button>
              <span className="text-xs font-semibold text-slate-600 px-3">
                Page <strong className="text-slate-900">{page}</strong> of <strong className="text-slate-900">{totalPages}</strong>
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages || isLoading}
                className="h-9 px-3 border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-40 text-xs gap-1 shadow-xs"
              >
                Next <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filters Slide-over Modal */}
      {mobileFiltersOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative ml-auto h-full w-full max-w-xs bg-white p-5 shadow-2xl overflow-y-auto z-10 space-y-4 text-slate-900">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <h2 className="text-sm font-bold text-slate-900">Filter Products</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="text-slate-500 hover:text-slate-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <CatalogFiltersSidebar
              categories={facets.categories}
              brands={facets.brands}
              selectedCategoryId={selectedCategoryId}
              selectedBrandId={selectedBrandId}
              inStockOnly={inStockOnly}
              onSaleOnly={onSaleOnly}
              minPrice={minPrice}
              maxPrice={maxPrice}
              onFilterChange={(f) => {
                handleFilterChange(f);
                setMobileFiltersOpen(false);
              }}
              onReset={() => {
                handleResetFilters();
                setMobileFiltersOpen(false);
              }}
            />
          </div>
        </div>
      )}
      </main>

      {/* Floating Support Chatbot */}
      <CustomerChatbotWidget />
    </div>
  );
}

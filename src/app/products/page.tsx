"use client";

import * as React from "react";
import Link from "next/link";
import { Plus, Download, Upload } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { ProductTable } from "@/modules/products/components/ProductTable";
import { ProductFilters } from "@/modules/products/components/ProductFilters";
import { listProductsAction, deleteProductAction } from "@/modules/products/actions/product.actions";
import { listCategoriesAction } from "@/modules/products/actions/category.actions";
import { listBrandsAction } from "@/modules/products/actions/brand.actions";
import { listUnitsAction } from "@/modules/products/actions/unit.actions";
import { ProductExportService } from "@/modules/products/services/product-export.service";
import { ProductFilterParams, ProductListItem } from "@/types/product.types";
import { PermissionGate } from "@/components/auth/PermissionGate";

import { useSearchParams } from "next/navigation";

export default function ProductsPage() {
  return (
    <React.Suspense fallback={<div className="p-8 text-center text-xs text-muted-foreground">Loading catalog...</div>}>
      <ProductsContent />
    </React.Suspense>
  );
}

function ProductsContent() {
  const searchParams = useSearchParams();
  const urlSearch = searchParams?.get("search") || "";

  const [filters, setFilters] = React.useState<ProductFilterParams>({
    page: 1,
    pageSize: 10,
    search: urlSearch,
  });

  React.useEffect(() => {
    if (urlSearch && urlSearch !== filters.search) {
      setFilters((prev) => ({ ...prev, search: urlSearch, page: 1 }));
    }
  }, [urlSearch]);
  const [products, setProducts] = React.useState<ProductListItem[]>([]);
  const [total, setTotal] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(1);
  const [isLoading, setIsLoading] = React.useState(true);

  const [categories, setCategories] = React.useState<{ id: string; name: string }[]>([]);
  const [brands, setBrands] = React.useState<{ id: string; name: string }[]>([]);
  const [units, setUnits] = React.useState<{ id: string; shortName: string }[]>([]);

  const storeId = "store_delhi_01";
  const userId = "usr_admin";

  const fetchCatalogData = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const [res, catList, brandList, unitList] = await Promise.all([
        listProductsAction(storeId, filters),
        listCategoriesAction(storeId),
        listBrandsAction(storeId),
        listUnitsAction(storeId),
      ]);

      setProducts(res.products);
      setTotal(res.total);
      setTotalPages(res.totalPages);
      setCategories(catList);
      setBrands(brandList);
      setUnits(unitList);
    } catch (_err) {
      // Fallback metric lists if database is unpopulated or offline
    } finally {
      setIsLoading(false);
    }
  }, [filters, storeId]);

  React.useEffect(() => {
    fetchCatalogData();
  }, [fetchCatalogData]);

  const handleExportExcel = async () => {
    const buffer = await ProductExportService.exportProductsExcel(products);
    const blob = new Blob([new Uint8Array(buffer)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `lalgopal_products_export_${Date.now()}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleToggleStatus = async (id: string, currentStatus: boolean) => {
    fetchCatalogData();
  };

  const handleDuplicate = async (id: string) => {
    fetchCatalogData();
  };

  const handleDelete = async (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete product "${name}"?`)) {
      await deleteProductAction(id, storeId, userId);
      fetchCatalogData();
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <PageHeader
        title="Products Catalog & SKUs"
        description="Manage departmental store product SKUs, prices, categories, units, and barcode mappings"
        isLoading={isLoading}
      >
        <PermissionGate permission="products.export">
          <Button variant="outline" size="sm" onClick={handleExportExcel} className="gap-1.5 text-xs font-semibold">
            <Download className="h-4 w-4 text-emerald-600" /> Export Excel
          </Button>
        </PermissionGate>

        <PermissionGate permission="products.import">
          <Link href="/products/import">
            <Button variant="outline" size="sm" className="gap-1.5 text-xs font-semibold">
              <Upload className="h-4 w-4 text-emerald-600" /> Import
            </Button>
          </Link>
        </PermissionGate>

        <PermissionGate permission="products.create">
          <Link href="/products/new">
            <Button variant="emerald" size="sm" className="gap-1.5 text-xs font-bold shadow-sm">
              <Plus className="h-4 w-4" /> Add Product SKU
            </Button>
          </Link>
        </PermissionGate>
      </PageHeader>

      <ProductFilters
        filters={filters}
        categories={categories}
        brands={brands}
        units={units}
        onChange={setFilters}
        onReset={() => setFilters({ page: 1, pageSize: 10 })}
      />

      <ProductTable
        products={products}
        total={total}
        page={filters.page || 1}
        pageSize={filters.pageSize || 10}
        totalPages={totalPages}
        isLoading={isLoading}
        onPageChange={(p) => setFilters((prev) => ({ ...prev, page: p }))}
        onPageSizeChange={(s) => setFilters((prev) => ({ ...prev, pageSize: s, page: 1 }))}
        onSortChange={(f) =>
          setFilters((prev) => ({
            ...prev,
            sortBy: f as any,
            sortOrder: prev.sortBy === f && prev.sortOrder === "asc" ? "desc" : "asc",
          }))
        }
        onToggleStatus={handleToggleStatus}
        onDuplicate={handleDuplicate}
        onDelete={handleDelete}
      />
    </div>
  );
}

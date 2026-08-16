"use client";

import * as React from "react";
import { useRouter, useParams } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { ProductForm } from "@/modules/products/components/ProductForm";
import { getProductByIdAction, updateProductAction } from "@/modules/products/actions/product.actions";
import { listCategoriesAction } from "@/modules/products/actions/category.actions";
import { listBrandsAction } from "@/modules/products/actions/brand.actions";
import { listUnitsAction } from "@/modules/products/actions/unit.actions";
import { ProductDetail } from "@/types/product.types";
import { ProductFormValues } from "@/modules/products/validations/product.schema";
import { CardSkeleton } from "@/components/ui/skeleton";

export default function EditProductPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [product, setProduct] = React.useState<ProductDetail | null>(null);
  const [categories, setCategories] = React.useState<{ id: string; name: string }[]>([]);
  const [brands, setBrands] = React.useState<{ id: string; name: string }[]>([]);
  const [units, setUnits] = React.useState<{ id: string; name: string; shortName: string }[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isSaving, setIsSaving] = React.useState(false);

  const storeId = "store_delhi_01";
  const userId = "usr_admin";

  React.useEffect(() => {
    if (!id) return;
    Promise.all([
      getProductByIdAction(id, storeId),
      listCategoriesAction(storeId),
      listBrandsAction(storeId),
      listUnitsAction(storeId),
    ])
      .then(([prod, catList, brandList, unitList]) => {
        setProduct(prod);
        setCategories(catList || []);
        setBrands(brandList || []);
        setUnits(unitList || []);
      })
      .catch((_err) => {
        setProduct(null);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [id, storeId]);

  const handleSubmit = async (values: ProductFormValues) => {
    setIsSaving(true);
    try {
      await updateProductAction(id, storeId, userId, values);
      router.push(`/products/${id}`);
      router.refresh();
    } catch (err: any) {
      alert(err.message || "Failed to update product SKU");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-5xl mx-auto p-4">
        <CardSkeleton />
      </div>
    );
  }

  if (!product) {
    return <div className="text-center py-16 text-muted-foreground">Product record not found.</div>;
  }

  const initialValues: Partial<ProductFormValues> = {
    name: product.name,
    sku: product.sku,
    description: product.description || undefined,
    categoryId: product.categoryId,
    brandId: product.brandId,
    unitId: product.unitId,
    purchasePrice: product.purchasePrice,
    sellingPrice: product.sellingPrice,
    mrp: product.mrp,
    taxRate: product.taxRate,
    minimumStock: product.minimumStock,
    maximumStock: product.maximumStock,
    reorderQuantity: product.reorderQuantity,
    trackInventory: product.trackInventory,
    allowNegativeStock: product.allowNegativeStock,
    hasExpiry: product.hasExpiry,
    isActive: product.isActive,
    barcode: product.primaryBarcode && product.primaryBarcode !== "—" ? product.primaryBarcode : "",
    barcodeType: "CODE128",
    variants: (product.variants || []).map((v) => ({
      id: v.id,
      name: v.name,
      sku: v.sku,
      purchasePrice: v.purchasePrice,
      sellingPrice: v.sellingPrice,
      mrp: v.mrp,
      barcode: (v as any).barcode || (v as any).barcodes?.[0] || "",
      isActive: v.isActive,
    })),
    images: (product.images || []).map((img) => img.url),
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <PageHeader
        title={`Edit Product — ${product.name}`}
        description={`Update prices, barcodes, and inventory configuration for ${product.sku}`}
      />

      <ProductForm
        initialValues={initialValues}
        categories={categories}
        brands={brands}
        units={units}
        onSubmit={handleSubmit}
        isLoading={isSaving}
        isEditMode={true}
      />
    </div>
  );
}

"use client";

import * as React from "react";
import { useRouter, useParams } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { ProductForm } from "@/modules/products/components/ProductForm";
import { ProductService } from "@/modules/products/services/product.service";
import { CategoryService } from "@/modules/products/services/category.service";
import { BrandService } from "@/modules/products/services/brand.service";
import { UnitService } from "@/modules/products/services/unit.service";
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
    Promise.all([
      ProductService.getProductById(id, storeId),
      CategoryService.listCategories(storeId),
      BrandService.listBrands(storeId),
      UnitService.listUnits(storeId),
    ]).then(([prod, catList, brandList, unitList]) => {
      setProduct(prod);
      setCategories(catList);
      setBrands(brandList);
      setUnits(unitList);
      setIsLoading(false);
    });
  }, [id]);

  const handleSubmit = async (values: ProductFormValues) => {
    setIsSaving(true);
    try {
      await ProductService.updateProduct(id, storeId, userId, values);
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
    barcode: product.primaryBarcode,
    variants: product.variants,
    images: product.images.map((img) => img.url),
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

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { ProductForm } from "@/modules/products/components/ProductForm";
import { createProductAction } from "@/modules/products/actions/product.actions";
import { listCategoriesAction } from "@/modules/products/actions/category.actions";
import { listBrandsAction } from "@/modules/products/actions/brand.actions";
import { listUnitsAction } from "@/modules/products/actions/unit.actions";
import { ProductFormValues } from "@/modules/products/validations/product.schema";

export default function NewProductPage() {
  const router = useRouter();
  const [categories, setCategories] = React.useState<{ id: string; name: string }[]>([]);
  const [brands, setBrands] = React.useState<{ id: string; name: string }[]>([]);
  const [units, setUnits] = React.useState<{ id: string; name: string; shortName: string }[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);

  const storeId = "store_delhi_01";
  const userId = "usr_admin";

  React.useEffect(() => {
    Promise.all([
      listCategoriesAction(storeId),
      listBrandsAction(storeId),
      listUnitsAction(storeId),
    ]).then(([catList, brandList, unitList]) => {
      setCategories(catList);
      setBrands(brandList);
      setUnits(unitList);
    });
  }, []);

  const handleSubmit = async (values: ProductFormValues) => {
    setIsLoading(true);
    try {
      await createProductAction(storeId, userId, values);
      router.push("/products");
      router.refresh();
    } catch (err: any) {
      alert(err.message || "Failed to create product SKU");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <PageHeader
        title="Add New Product SKU"
        description="Register a new retail product SKU, prices, inventory rules, and barcodes"
      />

      <ProductForm
        categories={categories}
        brands={brands}
        units={units}
        onSubmit={handleSubmit}
        isLoading={isLoading}
      />
    </div>
  );
}

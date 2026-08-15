"use client";

import * as React from "react";
import { BrandManager, BrandItem } from "@/modules/products/components/BrandManager";
import {
  listBrandsAction,
  createBrandAction,
  updateBrandAction,
  deleteBrandAction,
} from "@/modules/products/actions/brand.actions";

export default function BrandsPage() {
  const [brands, setBrands] = React.useState<BrandItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const storeId = "store_delhi_01";

  const fetchBrands = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const list = await listBrandsAction(storeId);
      setBrands(list as unknown as BrandItem[]);
    } catch (_err) {
      setBrands([]);
    } finally {
      setIsLoading(false);
    }
  }, [storeId]);

  React.useEffect(() => {
    fetchBrands();
  }, [fetchBrands]);

  const handleSaveBrand = async (data: { id?: string; name: string; description?: string; isActive: boolean }) => {
    if (data.id) {
      await updateBrandAction(data.id, data as any);
    } else {
      await createBrandAction(storeId, data as any);
    }
    fetchBrands();
  };

  const handleDeleteBrand = async (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete brand "${name}"?`)) {
      await deleteBrandAction(id);
      fetchBrands();
    }
  };

  return (
    <BrandManager
      brands={brands}
      isLoading={isLoading}
      onSaveBrand={handleSaveBrand}
      onDeleteBrand={handleDeleteBrand}
    />
  );
}

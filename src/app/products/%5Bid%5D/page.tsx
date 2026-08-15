"use client";

import * as React from "react";
import { useRouter, useParams } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { ProductDetailView } from "@/modules/products/components/ProductDetailView";
import { getProductByIdAction, deleteProductAction } from "@/modules/products/actions/product.actions";
import { ProductDetail } from "@/types/product.types";
import { CardSkeleton } from "@/components/ui/skeleton";

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [product, setProduct] = React.useState<ProductDetail | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);

  const storeId = "store_delhi_01";
  const userId = "usr_admin";

  const fetchProduct = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await getProductByIdAction(id, storeId);
      setProduct(data);
    } catch (_err) {
      setProduct(null);
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  React.useEffect(() => {
    if (id) fetchProduct();
  }, [id, fetchProduct]);

  const handleToggleStatus = async (_isActive: boolean) => {
    fetchProduct();
  };

  const handleDuplicate = async () => {
    router.push("/products");
  };

  const handleDelete = async () => {
    if (confirm(`Are you sure you want to delete product "${product?.name}"?`)) {
      await deleteProductAction(id, storeId, userId);
      router.push("/products");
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
    return (
      <div className="text-center py-16 text-muted-foreground">
        Product record not found.
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <PageHeader
        title={product.name}
        description={`Product SKU Details for ${product.sku}`}
      />

      <ProductDetailView
        product={product}
        onToggleStatus={handleToggleStatus}
        onDuplicate={handleDuplicate}
        onDelete={handleDelete}
      />
    </div>
  );
}

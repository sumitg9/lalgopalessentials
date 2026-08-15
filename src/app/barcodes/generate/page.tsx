"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { BarcodeGeneratorForm } from "@/modules/barcode/components/BarcodeGeneratorForm";
import { BarcodeService } from "@/modules/barcode/services/barcode.service";
import { ProductService } from "@/modules/products/services/product.service";
import { BarcodeType } from "@/types/prisma-enums";

export default function BarcodeGeneratePage() {
  const router = useRouter();
  const [products, setProducts] = React.useState<{ id: string; name: string; sku: string }[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);

  const storeId = "store_delhi_01";
  const userId = "usr_admin";

  React.useEffect(() => {
    ProductService.listProducts(storeId, { page: 1, pageSize: 100 }).then((res) => {
      setProducts(res.products.map((p) => ({ id: p.id, name: p.name, sku: p.sku })));
    });
  }, []);

  const handleSubmit = async (data: { productId: string; barcode: string; type: BarcodeType; isPrimary: boolean }) => {
    setIsLoading(true);
    try {
      await BarcodeService.createBarcode(storeId, userId, {
        storeId,
        productId: data.productId,
        barcode: data.barcode,
        type: data.type,
        isPrimary: data.isPrimary,
        isActive: true,
      });
      router.push("/barcode");
      router.refresh();
    } catch (err: any) {
      alert(err.message || "Failed to assign generated barcode");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <PageHeader
        title="Barcode Generator Workspace"
        description="Generate EAN-13, EAN-8, or internal barcode sequences with valid check digits"
      />

      <BarcodeGeneratorForm
        products={products}
        onSubmit={handleSubmit}
        isLoading={isLoading}
      />
    </div>
  );
}

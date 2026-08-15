"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { BulkAdjustmentForm } from "@/modules/inventory/components/BulkAdjustmentForm";
import { InventoryService } from "@/modules/inventory/services/inventory.service";
import { BulkAdjustmentRow } from "@/types/inventory.types";

export default function BulkAdjustmentPage() {
  const router = useRouter();
  const [products, setProducts] = React.useState<{ id: string; name: string; sku: string; currentStock: number }[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);

  const storeId = "store_delhi_01";
  const userId = "usr_admin";

  React.useEffect(() => {
    InventoryService.getInventoryList(storeId, { page: 1, pageSize: 100 }).then((res) => {
      setProducts(res.items.map((i) => ({ id: i.productId, name: i.productName, sku: i.sku, currentStock: i.quantity })));
    });
  }, []);

  const handleSubmit = async (data: { reason: string; notes?: string; items: BulkAdjustmentRow[] }) => {
    setIsLoading(true);
    try {
      await InventoryService.bulkAdjustStock(userId, {
        storeId,
        reason: data.reason,
        notes: data.notes,
        items: data.items,
      });
      router.push("/inventory");
      router.refresh();
    } catch (err: any) {
      alert(err.message || "Failed to execute bulk stock adjustment");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <PageHeader
        title="Bulk Stock Count Adjustment Workspace"
        description="Reconcile multiple product stock levels simultaneously following physical inventory audits"
      />

      <BulkAdjustmentForm
        products={products}
        onSubmit={handleSubmit}
        isLoading={isLoading}
      />
    </div>
  );
}

"use client";

import * as React from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { LowStockTable } from "@/modules/inventory/components/LowStockTable";
import { StockAdjustmentDialog } from "@/modules/inventory/components/StockAdjustmentDialog";
import { InventoryService } from "@/modules/inventory/services/inventory.service";
import { InventoryListItem, StockAdjustmentInput } from "@/types/inventory.types";

export default function LowStockPage() {
  const [items, setItems] = React.useState<InventoryListItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [selectedAdjustItem, setSelectedAdjustItem] = React.useState<InventoryListItem | null>(null);
  const [adjustDialogOpen, setAdjustDialogOpen] = React.useState(false);

  const storeId = "store_delhi_01";
  const userId = "usr_admin";

  const fetchLowStock = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await InventoryService.getInventoryList(storeId, { page: 1, pageSize: 100 });
      const lowItems = res.items.filter((i) => i.status === "LOW_STOCK" || i.status === "CRITICAL");
      setItems(lowItems);
    } catch (_err) {
      setItems([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchLowStock();
  }, [fetchLowStock]);

  const handleAdjustSubmit = async (input: StockAdjustmentInput) => {
    await InventoryService.adjustStock(storeId, userId, input);
    fetchLowStock();
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <PageHeader
        title="Low Stock Warning Alerts"
        description="Monitor products approaching minimum threshold levels requiring reorder replenishment"
      />

      <LowStockTable
        items={items}
        onOpenAdjust={(item) => {
          setSelectedAdjustItem(item);
          setAdjustDialogOpen(true);
        }}
      />

      <StockAdjustmentDialog
        open={adjustDialogOpen}
        item={selectedAdjustItem}
        onOpenChange={setAdjustDialogOpen}
        onSubmit={handleAdjustSubmit}
      />
    </div>
  );
}

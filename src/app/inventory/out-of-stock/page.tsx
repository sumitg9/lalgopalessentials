"use client";

import * as React from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { OutOfStockTable } from "@/modules/inventory/components/OutOfStockTable";
import { StockAdjustmentDialog } from "@/modules/inventory/components/StockAdjustmentDialog";
import { InventoryService } from "@/modules/inventory/services/inventory.service";
import { InventoryListItem, StockAdjustmentInput } from "@/types/inventory.types";

export default function OutOfStockPage() {
  const [items, setItems] = React.useState<InventoryListItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [selectedAdjustItem, setSelectedAdjustItem] = React.useState<InventoryListItem | null>(null);
  const [adjustDialogOpen, setAdjustDialogOpen] = React.useState(false);

  const storeId = "store_delhi_01";
  const userId = "usr_admin";

  const fetchOutOfStock = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await InventoryService.getInventoryList(storeId, { page: 1, pageSize: 100 });
      const outItems = res.items.filter((i) => i.status === "OUT_OF_STOCK" || i.status === "NEGATIVE");
      setItems(outItems);
    } catch (_err) {
      setItems([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchOutOfStock();
  }, [fetchOutOfStock]);

  const handleAdjustSubmit = async (input: StockAdjustmentInput) => {
    await InventoryService.adjustStock(storeId, userId, input);
    fetchOutOfStock();
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <PageHeader
        title="Out of Stock Items"
        description="Products with zero available inventory preventing POS billing"
      />

      <OutOfStockTable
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

"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { StockStatusBadge } from "@/modules/inventory/components/StockStatusBadge";
import { StockMovementTable } from "@/modules/inventory/components/StockMovementTable";
import { InventoryService } from "@/modules/inventory/services/inventory.service";
import { StockMovementService } from "@/modules/inventory/services/stock-movement.service";
import { InventoryListItem, StockMovementItem } from "@/types/inventory.types";
import { formatCurrency } from "@/lib/utils";
import { CardSkeleton } from "@/components/ui/skeleton";

export default function InventoryDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const [item, setItem] = React.useState<InventoryListItem | null>(null);
  const [movements, setMovements] = React.useState<StockMovementItem[]>([]);
  const [totalMovements, setTotalMovements] = React.useState(0);
  const [isLoading, setIsLoading] = React.useState(true);

  const storeId = "store_delhi_01";

  const fetchDetail = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await InventoryService.getInventoryList(storeId, { page: 1, pageSize: 100 });
      const target = res.items.find((i) => i.id === id);
      if (target) {
        setItem(target);
        const movRes = await StockMovementService.listMovements(storeId, { productId: target.productId, pageSize: 10 });
        setMovements(movRes.items);
        setTotalMovements(movRes.total);
      }
    } catch (_err) {
      setItem(null);
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  React.useEffect(() => {
    if (id) fetchDetail();
  }, [id, fetchDetail]);

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-5xl mx-auto p-4">
        <CardSkeleton />
      </div>
    );
  }

  if (!item) {
    return <div className="text-center py-16 text-muted-foreground">Inventory record not found.</div>;
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <PageHeader
        title={`Stock Detail — ${item.productName}`}
        description={`Physical stock metrics and movement audit trail for ${item.sku}`}
      />

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
        <Card>
          <CardContent className="p-4">
            <span className="text-muted-foreground font-semibold">Physical On Hand</span>
            <h3 className="text-2xl font-extrabold text-foreground mt-1">{item.quantity} {item.unitName}</h3>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <span className="text-muted-foreground font-semibold">Reserved Stock</span>
            <h3 className="text-2xl font-extrabold text-muted-foreground mt-1">{item.reservedQuantity} {item.unitName}</h3>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <span className="text-muted-foreground font-semibold">Available Stock</span>
            <h3 className="text-2xl font-extrabold text-emerald-600 mt-1">{item.availableQuantity} {item.unitName}</h3>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <span className="text-muted-foreground font-semibold">Stock Status</span>
            <div className="mt-2">
              <StockStatusBadge status={item.status} />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-bold">Recent Stock Movements</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <StockMovementTable
            items={movements}
            total={totalMovements}
            page={1}
            pageSize={10}
            totalPages={1}
            onPageChange={() => {}}
          />
        </CardContent>
      </Card>
    </div>
  );
}

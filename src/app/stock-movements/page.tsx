"use client";

import * as React from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { StockMovementTable } from "@/modules/inventory/components/StockMovementTable";
import { StockMovementService } from "@/modules/inventory/services/stock-movement.service";
import { StockMovementFilterParams, StockMovementItem } from "@/types/inventory.types";

export default function StockMovementsPage() {
  const [filters, setFilters] = React.useState<StockMovementFilterParams>({ page: 1, pageSize: 10 });
  const [items, setItems] = React.useState<StockMovementItem[]>([]);
  const [total, setTotal] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(1);
  const [isLoading, setIsLoading] = React.useState(true);

  const storeId = "store_delhi_01";

  const fetchMovements = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await StockMovementService.listMovements(storeId, filters);
      setItems(res.items);
      setTotal(res.total);
      setTotalPages(res.totalPages);
    } catch (_err) {
      setItems([]);
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  React.useEffect(() => {
    fetchMovements();
  }, [fetchMovements]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <PageHeader
        title="Immutable Stock Movement Ledger"
        description="Audit log of all stock increases, decreases, adjustments, transfers, and sales transactions"
      />

      <StockMovementTable
        items={items}
        total={total}
        page={filters.page || 1}
        pageSize={filters.pageSize || 10}
        totalPages={totalPages}
        isLoading={isLoading}
        onPageChange={(p) => setFilters((prev) => ({ ...prev, page: p }))}
      />
    </div>
  );
}

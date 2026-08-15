"use client";

import * as React from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { OrderFilters } from "@/modules/orders/components/OrderFilters";
import { OrderDirectoryTable } from "@/modules/orders/components/OrderDirectoryTable";
import { OrderService } from "@/modules/orders/services/order.service";
import { OrderFilterParams, OrderListItem } from "@/types/orders.types";

export default function OrdersDirectoryPage() {
  const storeId = "store_delhi_01";

  const [filters, setFilters] = React.useState<OrderFilterParams>({ page: 1, pageSize: 10 });
  const [items, setItems] = React.useState<OrderListItem[]>([]);
  const [total, setTotal] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(1);
  const [isLoading, setIsLoading] = React.useState(true);

  const fetchOrders = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await OrderService.listOrders(storeId, filters);
      setItems(res.items);
      setTotal(res.total);
      setTotalPages(res.totalPages);
    } catch (_err) {
      setItems([]);
    } finally {
      setIsLoading(false);
    }
  }, [storeId, filters]);

  React.useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <PageHeader
        title="Orders & Payments Directory"
        description="Comprehensive store sales orders, payment breakdown, order sources, and lifecycle status management"
      />

      <OrderFilters
        onSearchChange={(q) => setFilters((prev) => ({ ...prev, search: q, page: 1 }))}
        onSourceChange={(src) => setFilters((prev) => ({ ...prev, source: src as any, page: 1 }))}
        onStatusChange={(st) => setFilters((prev) => ({ ...prev, status: st as any, page: 1 }))}
        onPaymentStatusChange={(pst) => setFilters((prev) => ({ ...prev, paymentStatus: pst as any, page: 1 }))}
        onStartDateChange={(dt) => setFilters((prev) => ({ ...prev, startDate: dt, page: 1 }))}
        onEndDateChange={(dt) => setFilters((prev) => ({ ...prev, endDate: dt, page: 1 }))}
        onReset={() => setFilters({ page: 1, pageSize: 10 })}
      />

      <OrderDirectoryTable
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

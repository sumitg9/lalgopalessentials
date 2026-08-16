"use client";

import * as React from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { POSTransactionTable } from "@/modules/pos/components/POSTransactionTable";
import { ReceiptModal } from "@/modules/pos/components/ReceiptModal";
import { listTransactionsAction, getTransactionByIdAction, voidSaleAction } from "@/modules/pos/actions/pos.actions";
import { POSTransactionListItem, POSFilterParams } from "@/types/pos.types";
import { ReceiptData } from "@/modules/pos/services/receipt.service";

export default function POSTransactionsPage() {
  const storeId = "store_delhi_01";
  const userId = "usr_admin";

  const [filters, setFilters] = React.useState<POSFilterParams>({ page: 1, pageSize: 10 });
  const [items, setItems] = React.useState<POSTransactionListItem[]>([]);
  const [total, setTotal] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(1);
  const [isLoading, setIsLoading] = React.useState(true);

  const [receiptModalOpen, setReceiptModalOpen] = React.useState(false);
  const [receiptData, setReceiptData] = React.useState<ReceiptData | null>(null);

  const fetchTransactions = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await listTransactionsAction(storeId, filters);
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
    fetchTransactions();
  }, [fetchTransactions]);

  const handleVoidOrder = async (orderId: string, reason: string) => {
    await voidSaleAction(storeId, userId, orderId, reason);
    fetchTransactions();
  };

  const handleReprintReceipt = async (orderId: string) => {
    const order = await getTransactionByIdAction(orderId, storeId);
    setReceiptData({
      storeName: order.store.name,
      storeAddress: order.store.address || undefined,
      storePhone: order.store.phone || undefined,
      gstNumber: order.store.gstNumber || undefined,
      orderNumber: order.orderNumber,
      createdAt: order.createdAt instanceof Date ? order.createdAt.toISOString() : String(order.createdAt),
      cashierName: order.cashier?.name || "Online Cashier",
      customerName: order.customer?.name || "Walk-in Customer",
      items: order.items.map((i: any) => ({
        name: i.productNameSnapshot,
        sku: i.skuSnapshot,
        quantity: Number(i.quantity),
        unitName: "PCS",
        unitPrice: Number(i.unitPrice),
        lineDiscount: Number(i.discount),
        lineTotal: Number(i.total),
      })),
      subtotal: Number(order.subtotal),
      discountTotal: Number(order.discount),
      taxTotal: Number(order.tax),
      cgst: Number(order.tax) / 2,
      sgst: Number(order.tax) / 2,
      roundOff: Number(order.roundOff),
      grandTotal: Number(order.total),
      paidAmount: Number(order.paidAmount),
      changeAmount: Number(order.changeAmount),
      payments: order.payments.map((p: any) => ({ method: p.method, amount: Number(p.amount) })),
    });
    setReceiptModalOpen(true);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <PageHeader
        title="POS Sales Transactions History"
        description="View past receipts, print thermal receipts, and void transactions with audit logs"
      />

      <POSTransactionTable
        items={items}
        total={total}
        page={filters.page || 1}
        pageSize={filters.pageSize || 10}
        totalPages={totalPages}
        isLoading={isLoading}
        onPageChange={(p) => setFilters((prev) => ({ ...prev, page: p }))}
        onSearchChange={(q) => setFilters((prev) => ({ ...prev, search: q, page: 1 }))}
        onStatusChange={(st) => setFilters((prev) => ({ ...prev, status: st as any, page: 1 }))}
        onVoidOrder={handleVoidOrder}
        onReprintReceipt={handleReprintReceipt}
      />

      <ReceiptModal
        open={receiptModalOpen}
        receiptData={receiptData}
        onOpenChange={setReceiptModalOpen}
      />
    </div>
  );
}

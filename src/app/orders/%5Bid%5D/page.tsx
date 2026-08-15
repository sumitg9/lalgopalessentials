"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { OrderDetailView } from "@/modules/orders/components/OrderDetailView";
import { RefundModal } from "@/modules/orders/components/RefundModal";
import { OrderService } from "@/modules/orders/services/order.service";
import { RefundService } from "@/modules/orders/services/refund.service";
import { OrderDetail } from "@/types/orders.types";
import { PaymentMethod } from "@/types/prisma-enums";

export default function OrderDetailPage() {
  const params = useParams();
  const id = params?.id as string;
  const storeId = "store_delhi_01";
  const userId = "usr_admin";

  const [order, setOrder] = React.useState<OrderDetail | null>(null);
  const [refundModalOpen, setRefundModalOpen] = React.useState(false);
  const [isSubmittingRefund, setIsSubmittingRefund] = React.useState(false);

  const fetchOrderDetail = React.useCallback(async () => {
    if (!id) return;
    try {
      const res = await OrderService.getOrderById(id, storeId);
      setOrder(res);
    } catch (_err) {
      setOrder(null);
    }
  }, [id, storeId]);

  React.useEffect(() => {
    fetchOrderDetail();
  }, [fetchOrderDetail]);

  const handleConfirmRefund = async (input: { amount: number; method: PaymentMethod; reason: string; restockInventory: boolean }) => {
    if (!order) return;
    setIsSubmittingRefund(true);
    try {
      await RefundService.createRefund(storeId, userId, {
        orderId: order.id,
        amount: input.amount,
        method: input.method,
        reason: input.reason,
        restockInventory: input.restockInventory,
      });
      setRefundModalOpen(false);
      fetchOrderDetail();
    } catch (err: any) {
      alert(err.message || "Failed to process order refund");
    } finally {
      setIsSubmittingRefund(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!order) return;
    const reason = prompt("Enter cancellation reason:", "Customer requested cancellation");
    if (!reason) return;
    try {
      await OrderService.cancelOrder(storeId, userId, order.id, reason);
      fetchOrderDetail();
    } catch (err: any) {
      alert(err.message || "Failed to cancel order");
    }
  };

  if (!order) return <div className="p-12 text-center text-xs text-muted-foreground">Loading order details...</div>;

  return (
    <div className="max-w-7xl mx-auto pb-12">
      <OrderDetailView
        order={order}
        onOpenRefundModal={() => setRefundModalOpen(true)}
        onCancelOrder={handleCancelOrder}
      />

      <RefundModal
        open={refundModalOpen}
        order={order}
        onOpenChange={setRefundModalOpen}
        onConfirmRefund={handleConfirmRefund}
        isLoading={isSubmittingRefund}
      />
    </div>
  );
}

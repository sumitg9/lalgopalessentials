"use server";

import { OrderService } from "../services/order.service";
import { RefundService } from "../services/refund.service";
import { OrderFilterParams, RefundInput } from "@/types/orders.types";

export async function listOrdersAction(storeId: string, params: OrderFilterParams = {}) {
  return await OrderService.listOrders(storeId, params);
}

export async function getOrderByIdAction(id: string, storeId: string) {
  return await OrderService.getOrderById(id, storeId);
}

export async function cancelOrderAction(storeId: string, userId: string, orderId: string, reason: string) {
  return await OrderService.cancelOrder(storeId, userId, orderId, reason);
}

export async function createRefundAction(storeId: string, userId: string, input: RefundInput) {
  return await RefundService.createRefund(storeId, userId, input);
}

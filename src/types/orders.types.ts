import { OrderStatus, PaymentStatus, OrderSource, OrderChannel, PaymentMethod } from "@/types/prisma-enums";

export interface OrderFilterParams {
  storeId?: string;
  search?: string;
  source?: OrderSource | "ALL";
  channel?: OrderChannel | "ALL";
  status?: OrderStatus | "ALL";
  paymentStatus?: PaymentStatus | "ALL";
  startDate?: string;
  endDate?: string;
  customerId?: string;
  page?: number;
  pageSize?: number;
}

export interface OrderItemSnapshot {
  id: string;
  orderId: string;
  productId: string;
  variantId?: string | null;
  productNameSnapshot: string;
  skuSnapshot: string;
  barcodeSnapshot?: string | null;
  quantity: number;
  unitPrice: number;
  mrp: number;
  discount: number;
  taxRate: number;
  taxAmount: number;
  total: number;
}

export interface OrderPaymentRecord {
  id: string;
  storeId: string;
  orderId: string;
  method: PaymentMethod;
  amount: number;
  transactionReference?: string | null;
  status: PaymentStatus;
  paidAt: string;
  createdByName?: string;
}

export interface OrderRefundRecord {
  id: string;
  storeId: string;
  returnId: string;
  paymentId?: string | null;
  amount: number;
  method: PaymentMethod;
  reference?: string | null;
  createdAt: string;
}

export interface RefundInput {
  orderId: string;
  amount: number;
  method: PaymentMethod;
  reason: string;
  restockInventory?: boolean;
}

export interface OrderListItem {
  id: string;
  orderNumber: string;
  clientTransactionId?: string | null;
  storeId: string;
  storeName: string;
  source: OrderSource;
  channel: OrderChannel;
  cashierName?: string | null;
  customerName: string;
  customerPhone?: string | null;
  itemCount: number;
  subtotal: number;
  discount: number;
  tax: number;
  roundOff: number;
  total: number;
  paidAmount: number;
  dueAmount: number;
  changeAmount: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  createdAt: string;
}

export interface OrderListResult {
  items: OrderListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface OrderDetail {
  id: string;
  orderNumber: string;
  clientTransactionId?: string | null;
  storeId: string;
  storeName: string;
  storeAddress?: string | null;
  storePhone?: string | null;
  storeGst?: string | null;
  source: OrderSource;
  channel: OrderChannel;
  cashierId?: string | null;
  cashierName?: string | null;
  customerId?: string | null;
  customerName: string;
  customerPhone?: string | null;
  customerEmail?: string | null;
  deliveryAddressId?: string | null;
  deliveryFee?: number;
  cashbackDiscount?: number;
  cashbackEarned?: number;
  subtotal: number;
  discount: number;
  tax: number;
  roundOff: number;
  total: number;
  paidAmount: number;
  dueAmount: number;
  changeAmount: number;
  refundableAmount: number;
  alreadyRefundedAmount: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItemSnapshot[];
  payments: OrderPaymentRecord[];
  refunds: OrderRefundRecord[];
}

export interface OrderTimelineItem {
  id: string;
  status: string;
  notes?: string | null;
  createdAt: string;
  createdByName?: string | null;
}

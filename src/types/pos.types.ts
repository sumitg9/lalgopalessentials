import { OrderStatus, PaymentMethod, PaymentStatus, RegisterStatus, CashMovementType } from "@/types/prisma-enums";

export interface POSCartItem {
  productId: string;
  variantId?: string | null;
  barcodeId?: string | null;
  productName: string;
  sku: string;
  barcode?: string;
  unitName: string;
  decimalAllowed: boolean;
  quantity: number;
  unitPrice: number;
  mrp: number;
  taxRate: number;
  lineDiscount: number;
  lineTax: number;
  lineTotal: number;
  availableStock: number;
  allowNegativeStock: boolean;
  imageUrl?: string;
}

export interface POSCartTotals {
  subtotal: number;
  itemDiscountTotal: number;
  cartDiscount: number;
  totalDiscount: number;
  taxTotal: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  roundOff: number;
  grandTotal: number;
}

export interface POSCart {
  id: string;
  storeId: string;
  cashierId: string;
  customerId?: string | null;
  customerName?: string;
  customerPhone?: string;
  items: POSCartItem[];
  cartDiscount: number;
  notes?: string;
  createdAt: string;
}

export interface POSPaymentSplit {
  method: PaymentMethod;
  amount: number;
  transactionReference?: string;
}

export interface POSCheckoutInput {
  clientTransactionId: string;
  storeId: string;
  cashierId: string;
  customerId?: string | null;
  cartDiscount: number;
  notes?: string;
  payments: POSPaymentSplit[];
  items: {
    productId: string;
    variantId?: string | null;
    barcodeId?: string | null;
    quantity: number;
    unitPrice: number;
    discount: number;
  }[];
}

export interface POSTransactionListItem {
  id: string;
  orderNumber: string;
  clientTransactionId?: string | null;
  storeId: string;
  cashierName: string;
  customerName: string;
  itemCount: number;
  subtotal: number;
  discount: number;
  tax: number;
  roundOff: number;
  total: number;
  paidAmount: number;
  changeAmount: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethods: string[];
  createdAt: string;
}

export interface POSTransactionListResult {
  items: POSTransactionListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface RegisterSessionSummary {
  id: string;
  storeId: string;
  cashierId: string;
  cashierName: string;
  status: RegisterStatus;
  openingCash: number;
  cashSalesTotal: number;
  cardSalesTotal: number;
  upiSalesTotal: number;
  cashInTotal: number;
  cashOutTotal: number;
  expectedCash: number;
  closingCash?: number | null;
  difference?: number | null;
  notes?: string | null;
  openedAt: string;
  closedAt?: string | null;
}

export interface CashMovementInput {
  registerSessionId: string;
  type: CashMovementType;
  amount: number;
  reason: string;
}

export interface POSFilterParams {
  storeId?: string;
  search?: string;
  status?: OrderStatus | "ALL";
  paymentStatus?: PaymentStatus | "ALL";
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
}

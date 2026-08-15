import { InventoryTransactionType } from "@/types/prisma-enums";

export type StockStatus = "IN_STOCK" | "LOW_STOCK" | "CRITICAL" | "OUT_OF_STOCK" | "NEGATIVE";

export interface InventoryFilterParams {
  storeId?: string;
  search?: string;
  categoryId?: string;
  brandId?: string;
  stockStatus?: StockStatus | "ALL";
  hasReserved?: boolean;
  isNegative?: boolean;
  sortBy?: "product" | "onHand" | "available" | "valuation" | "updatedAt";
  sortOrder?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

export interface InventoryListItem {
  id: string;
  storeId: string;
  storeName: string;
  productId: string;
  productName: string;
  sku: string;
  primaryBarcode?: string;
  categoryName?: string;
  brandName?: string;
  unitName: string;
  decimalAllowed: boolean;
  variantId?: string | null;
  variantName?: string;
  quantity: number; // Physical On-Hand
  reservedQuantity: number; // Allocated
  availableQuantity: number; // quantity - reservedQuantity
  minimumStock: number;
  maximumStock: number;
  reorderQuantity: number;
  averageCost: number; // Weighted Average Cost
  sellingPrice: number;
  inventoryValue: number; // quantity * averageCost
  status: StockStatus;
  allowNegativeStock: boolean;
  updatedAt: string;
}

export interface InventoryListResult {
  items: InventoryListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface InventoryDetail extends InventoryListItem {
  description?: string;
  barcodes: { id: string; barcode: string; type: string; isPrimary: boolean }[];
  recentMovements: StockMovementItem[];
}

export interface StockMovementFilterParams {
  storeId?: string;
  search?: string;
  productId?: string;
  type?: InventoryTransactionType | "ALL";
  startDate?: string;
  endDate?: string;
  createdById?: string;
  page?: number;
  pageSize?: number;
}

export interface StockMovementItem {
  id: string;
  storeId: string;
  storeName: string;
  productId: string;
  productName: string;
  sku: string;
  variantId?: string | null;
  variantName?: string;
  type: InventoryTransactionType;
  typeLabel: string;
  quantity: number;
  previousQuantity: number;
  newQuantity: number;
  unitCost: number;
  totalCost: number;
  referenceType?: string | null;
  referenceId?: string | null;
  reason?: string | null;
  notes?: string | null;
  createdById?: string | null;
  createdByName?: string;
  createdAt: string;
}

export interface StockMovementResult {
  items: StockMovementItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface StockAdjustmentInput {
  storeId: string;
  productId: string;
  variantId?: string;
  type: InventoryTransactionType;
  quantityChange: number; // Positive to increase, negative to decrease
  unitCost?: number;
  reason: string;
  notes?: string;
  referenceType?: string;
  referenceId?: string;
}

export interface BulkAdjustmentRow {
  productId: string;
  variantId?: string;
  sku: string;
  productName: string;
  currentStock: number;
  newStock: number;
  reason: string;
  notes?: string;
}

export interface BulkAdjustmentInput {
  storeId: string;
  reason: string;
  notes?: string;
  items: BulkAdjustmentRow[];
}

export interface StoreTransferInput {
  sourceStoreId: string;
  destStoreId: string;
  productId: string;
  variantId?: string;
  quantity: number;
  notes?: string;
}

export interface InventoryValuationSummary {
  totalItemsCount: number;
  totalQuantityOnHand: number;
  totalQuantityAvailable: number;
  totalValuationAmount: number; // Total Sellable Physical Stock Value
  lowStockCount: number;
  outOfStockCount: number;
  criticalStockCount: number;
  categoryBreakdown: {
    categoryId: string;
    categoryName: string;
    itemCount: number;
    totalQuantity: number;
    valuation: number;
  }[];
}

export interface ColumnVisibilityInventory {
  product: boolean;
  sku: boolean;
  barcode: boolean;
  category: boolean;
  store: boolean;
  onHand: boolean;
  reserved: boolean;
  available: boolean;
  minStock: boolean;
  status: boolean;
  averageCost: boolean;
  valuation: boolean;
  updatedAt: boolean;
}

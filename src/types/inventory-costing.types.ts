import { Prisma } from "@prisma/client";

export type BatchSourceType = "PURCHASE" | "OPENING_BALANCE" | "ADJUSTMENT" | "RETURN";

export interface InventoryBatchItem {
  id: string;
  storeId: string;
  productId: string;
  productName?: string;
  sku?: string;
  variantId?: string | null;
  variantName?: string | null;
  purchaseId?: string | null;
  purchaseInvoiceNumber?: string | null;
  purchaseItemId?: string | null;
  supplierId?: string | null;
  supplierName?: string | null;
  batchNumber?: string | null;
  quantityReceived: number;
  quantityRemaining: number;
  unitCost: number;
  totalCost: number;
  receivedAt: string | Date;
  expiryDate?: string | Date | null;
  sourceType: BatchSourceType;
  notes?: string | null;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface BatchAllocationResult {
  inventoryBatchId: string;
  batchNumber?: string | null;
  quantityAllocated: number;
  unitCost: number;
  totalCost: number; // quantityAllocated * unitCost (COGS contribution)
}

export interface FIFOConsumptionResult {
  productId: string;
  variantId?: string | null;
  totalQuantityConsumed: number;
  totalCOGS: number;
  averageUnitCost: number;
  allocations: BatchAllocationResult[];
  remainingStock: number;
  newAverageCost: number;
}

export interface ReceivePurchaseItemInput {
  productId: string;
  variantId?: string | null;
  quantity: number;
  unitCost: number;
  batchNumber?: string;
  expiryDate?: Date | string;
  notes?: string;
}

export interface ReceivePurchaseBatchInput {
  storeId: string;
  purchaseId?: string;
  supplierId?: string;
  createdById?: string;
  items: ReceivePurchaseItemInput[];
  sourceType?: BatchSourceType;
}

export interface ProductCostHistoryItem {
  date: string | Date;
  supplierName: string;
  purchaseInvoiceNumber?: string | null;
  batchNumber?: string | null;
  quantity: number;
  unitCost: number;
  totalCost: number;
  sourceType: string;
}

export interface ProductCostSummary {
  productId: string;
  productName: string;
  sku: string;
  currentStock: number;
  averageCost: number;
  lastPurchaseCost: number;
  sellingPrice: number;
  totalInventoryValue: number;
}

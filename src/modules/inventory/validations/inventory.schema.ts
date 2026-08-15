import { z } from "zod";
import { InventoryTransactionType } from "@/types/prisma-enums";

export const stockAdjustmentSchema = z.object({
  storeId: z.string().min(1, "Store ID is required"),
  productId: z.string().min(1, "Product selection is required"),
  variantId: z.string().optional().nullable(),
  type: z.nativeEnum(InventoryTransactionType, {
    errorMap: () => ({ message: "Valid adjustment transaction type is required" }),
  }),
  quantityChange: z.coerce.number().refine((val) => val !== 0, "Quantity change cannot be zero"),
  unitCost: z.coerce.number().min(0, "Unit cost cannot be negative").optional(),
  reason: z.string().min(1, "Reason is required"),
  notes: z.string().optional(),
});

export type StockAdjustmentFormValues = z.infer<typeof stockAdjustmentSchema>;

export const bulkAdjustmentRowSchema = z.object({
  productId: z.string().min(1, "Product ID is required"),
  variantId: z.string().optional().nullable(),
  sku: z.string(),
  productName: z.string(),
  currentStock: z.number(),
  newStock: z.coerce.number().min(0, "New stock count cannot be negative"),
  reason: z.string().min(1, "Reason is required"),
  notes: z.string().optional(),
});

export const bulkAdjustmentSchema = z.object({
  storeId: z.string().min(1, "Store ID is required"),
  reason: z.string().min(1, "General adjustment reason is required"),
  notes: z.string().optional(),
  items: z.array(bulkAdjustmentRowSchema).min(1, "At least one product item is required for bulk adjustment"),
});

export type BulkAdjustmentFormValues = z.infer<typeof bulkAdjustmentSchema>;

export const storeTransferSchema = z.object({
  sourceStoreId: z.string().min(1, "Source store is required"),
  destStoreId: z.string().min(1, "Destination store is required"),
  productId: z.string().min(1, "Product is required"),
  variantId: z.string().optional().nullable(),
  quantity: z.coerce.number().positive("Transfer quantity must be greater than zero"),
  notes: z.string().optional(),
}).refine((data) => data.sourceStoreId !== data.destStoreId, {
  message: "Destination store must be different from source store",
  path: ["destStoreId"],
});

export type StoreTransferFormValues = z.infer<typeof storeTransferSchema>;

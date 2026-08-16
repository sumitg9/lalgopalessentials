import { z } from "zod";
import { BarcodeType } from "@/types/prisma-enums";

export const variantSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, "Variant name is required"),
  sku: z.string().min(1, "Variant SKU is required"),
  purchasePrice: z.coerce.number().min(0, "Purchase price must be non-negative"),
  sellingPrice: z.coerce.number().min(0, "Selling price must be non-negative"),
  mrp: z.coerce.number().min(0, "MRP must be non-negative"),
  barcode: z.string().optional(),
  isActive: z.boolean().default(true),
});

export const productSchema = z.object({
  name: z.string().min(1, "Product name is required").max(150, "Name is too long"),
  sku: z.string().min(1, "SKU is required"),
  description: z.string().optional(),
  categoryId: z.string().optional().nullable(),
  brandId: z.string().optional().nullable(),
  unitId: z.string().optional().nullable(),
  purchasePrice: z.coerce.number().min(0, "Purchase price must be non-negative"),
  sellingPrice: z.coerce.number().min(0, "Selling price must be non-negative"),
  mrp: z.coerce.number().min(0, "MRP must be non-negative"),
  taxRate: z.coerce.number().min(0, "Tax rate cannot be negative").max(100, "Tax rate cannot exceed 100%").optional().default(0),
  minimumStock: z.coerce.number().min(0, "Minimum stock must be non-negative"),
  maximumStock: z.coerce.number().min(0, "Maximum stock must be non-negative"),
  reorderQuantity: z.coerce.number().min(0, "Reorder quantity must be non-negative"),
  trackInventory: z.boolean().default(true),
  allowNegativeStock: z.boolean().default(false),
  hasExpiry: z.boolean().default(false),
  isActive: z.boolean().default(true),
  barcode: z.string().optional(),
  barcodeType: z.nativeEnum(BarcodeType).default("CODE128"),
  variants: z.array(variantSchema).optional().default([]),
  images: z.array(z.string()).optional().default([]),
});

export type ProductFormValues = z.infer<typeof productSchema>;

export const categorySchema = z.object({
  name: z.string().min(1, "Category name is required"),
  description: z.string().optional(),
  parentId: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
});

export type CategoryFormValues = z.infer<typeof categorySchema>;

export const brandSchema = z.object({
  name: z.string().min(1, "Brand name is required"),
  description: z.string().optional(),
  isActive: z.boolean().default(true),
});

export type BrandFormValues = z.infer<typeof brandSchema>;

export const unitSchema = z.object({
  name: z.string().min(1, "Unit name is required"),
  shortName: z.string().min(1, "Short unit code is required (e.g. KG, PCS)"),
  decimalAllowed: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export type UnitFormValues = z.infer<typeof unitSchema>;

import { BarcodeType } from "@/types/prisma-enums";

export interface ProductFilterParams {
  search?: string;
  categoryId?: string;
  brandId?: string;
  unitId?: string;
  status?: "all" | "active" | "inactive";
  trackInventory?: boolean;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: "name" | "sku" | "sellingPrice" | "purchasePrice" | "mrp" | "createdAt" | "updatedAt";
  sortOrder?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

export interface ProductListItem {
  id: string;
  name: string;
  sku: string;
  slug: string;
  categoryName?: string;
  brandName?: string;
  unitName?: string;
  purchasePrice: number;
  sellingPrice: number;
  mrp: number;
  taxRate: number;
  trackInventory: boolean;
  isActive: boolean;
  primaryBarcode?: string;
  primaryImageUrl?: string;
  updatedAt: string;
}

export interface ProductListResult {
  products: ProductListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface VariantItem {
  id?: string;
  name: string;
  sku: string;
  purchasePrice: number;
  sellingPrice: number;
  mrp: number;
  barcode?: string;
  isActive: boolean;
}

export interface ProductImageItem {
  id?: string;
  url: string;
  altText?: string;
  sortOrder: number;
  isPrimary: boolean;
}

export interface ProductDetail {
  id: string;
  storeId: string;
  name: string;
  slug: string;
  sku: string;
  description?: string | null;
  categoryId?: string | null;
  brandId?: string | null;
  unitId?: string | null;
  categoryName?: string;
  brandName?: string;
  unitName?: string;
  purchasePrice: number;
  sellingPrice: number;
  mrp: number;
  taxRate: number;
  minimumStock: number;
  maximumStock: number;
  reorderQuantity: number;
  trackInventory: boolean;
  allowNegativeStock: boolean;
  hasExpiry: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  primaryBarcode?: string;
  barcodes: { id: string; barcode: string; type: BarcodeType; isPrimary: boolean }[];
  images: ProductImageItem[];
  variants: VariantItem[];
}

export interface ColumnVisibilityState {
  product: boolean;
  sku: boolean;
  barcode: boolean;
  category: boolean;
  brand: boolean;
  unit: boolean;
  purchasePrice: boolean;
  sellingPrice: boolean;
  mrp: boolean;
  tax: boolean;
  status: boolean;
  updatedAt: boolean;
}

import { BarcodeType } from "@/types/prisma-enums";

export type ScanSource = "hardware" | "camera" | "manual";
export type ScanStatus = "FOUND" | "NOT_FOUND" | "INACTIVE" | "INVALID";

export interface BarcodeScanResult {
  code: string;
  source: ScanSource;
  timestamp: string;
  status: ScanStatus;
  message?: string;
  product?: {
    id: string;
    name: string;
    sku: string;
    sellingPrice: number;
    purchasePrice: number;
    mrp: number;
    taxRate: number;
    unitName: string;
    categoryName?: string;
    brandName?: string;
    imageUrl?: string;
  };
  variant?: {
    id: string;
    name: string;
    sku: string;
    sellingPrice: number;
  } | null;
  barcode?: {
    id: string;
    barcode: string;
    type: BarcodeType;
    isPrimary: boolean;
    isActive: boolean;
  };
  inventory?: {
    onHand: number;
    reserved: number;
    available: number;
    status: string;
  };
}

export interface BarcodeFilterParams {
  storeId?: string;
  search?: string;
  type?: BarcodeType | "ALL";
  productId?: string;
  isActive?: boolean;
  isPrimary?: boolean;
  categoryId?: string;
  brandId?: string;
  page?: number;
  pageSize?: number;
}

export interface BarcodeListItem {
  id: string;
  storeId: string;
  productId: string;
  productName: string;
  sku: string;
  variantId?: string | null;
  variantName?: string;
  barcode: string;
  type: BarcodeType;
  isPrimary: boolean;
  isActive: boolean;
  categoryName?: string;
  brandName?: string;
  sellingPrice: number;
  createdAt: string;
  updatedAt: string;
}

export interface BarcodeListResult {
  items: BarcodeListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface BarcodeFormValues {
  storeId: string;
  productId: string;
  variantId?: string | null;
  barcode: string;
  type: BarcodeType;
  isPrimary: boolean;
  isActive: boolean;
}

export type LabelSize = "small" | "medium" | "large" | "custom";

export interface LabelPrintConfig {
  size: LabelSize;
  widthMm: number;
  heightMm: number;
  showProductName: boolean;
  showSKU: boolean;
  showPrice: boolean;
  showMRP: boolean;
  showStoreName: boolean;
  copiesPerItem: number;
}

export interface PrintableLabelItem {
  productName: string;
  sku: string;
  barcode: string;
  barcodeType: BarcodeType;
  sellingPrice: number;
  mrp: number;
  storeName: string;
  copies: number;
}

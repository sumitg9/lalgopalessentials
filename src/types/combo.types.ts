import { ComboType } from "@/types/prisma-enums";

export interface ComboItemInput {
  productId: string;
  variantId?: string | null;
  quantity: number;
}

export interface ComboItemDetail {
  id: string;
  comboId: string;
  productId: string;
  productName: string;
  variantId?: string | null;
  variantName?: string | null;
  quantity: number;
}

export interface ComboDetail {
  id: string;
  storeId: string;
  name: string;
  sku: string;
  comboType: ComboType;
  price: number;
  buyQuantity?: number | null;
  getQuantity?: number | null;
  description?: string | null;
  priority: number;
  startDate?: string | null;
  endDate?: string | null;
  isActive: boolean;
  items: ComboItemDetail[];
  createdAt: string;
  updatedAt: string;
}

export interface ComboEvaluationResult {
  totalComboSavings: number;
  matchedCombos: {
    comboId: string;
    comboName: string;
    comboType: ComboType;
    savings: number;
    description: string;
  }[];
}

export interface ComboFilterParams {
  storeId?: string;
  search?: string;
  comboType?: ComboType | "ALL";
  isActive?: boolean;
}

export interface ComboCreateInput {
  name: string;
  sku: string;
  comboType: ComboType;
  price: number;
  buyQuantity?: number;
  getQuantity?: number;
  description?: string;
  priority?: number;
  startDate?: string;
  endDate?: string;
  isActive?: boolean;
  items: ComboItemInput[];
}

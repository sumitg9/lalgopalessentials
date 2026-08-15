import { CustomerStatus, CustomerType } from "@/types/prisma-enums";

export interface CustomerFilterParams {
  storeId?: string;
  search?: string;
  status?: CustomerStatus | "ALL";
  customerType?: CustomerType | "ALL";
  page?: number;
  pageSize?: number;
}

export interface CustomerAddressInput {
  id?: string;
  label?: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  country?: string;
  isDefault?: boolean;
}

export interface CustomerAddressRecord {
  id: string;
  customerId: string;
  label: string;
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
  createdAt: string;
}

export interface CustomerListItem {
  id: string;
  customerCode: string;
  storeId: string;
  name: string;
  phone: string;
  email?: string | null;
  status: CustomerStatus;
  customerType: CustomerType;
  totalOrders: number;
  totalSpent: number;
  netSpend: number;
  lastPurchaseDate?: string | null;
  createdAt: string;
}

export interface CustomerListResult {
  items: CustomerListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface CustomerSummaryStats {
  totalOrders: number;
  grossSpent: number;
  totalRefunded: number;
  netSpend: number;
  averageOrderValue: number;
  firstPurchaseDate?: string | null;
  lastPurchaseDate?: string | null;
}

export interface CustomerDetail {
  id: string;
  customerCode: string;
  storeId: string;
  storeName: string;
  name: string;
  phone: string;
  email?: string | null;
  status: CustomerStatus;
  customerType: CustomerType;
  dateOfBirth?: string | null;
  anniversary?: string | null;
  notes?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  addresses: CustomerAddressRecord[];
  summary: CustomerSummaryStats;
}

export interface CustomerFormValues {
  name: string;
  phone: string;
  email?: string;
  customerType?: CustomerType;
  status?: CustomerStatus;
  dateOfBirth?: string;
  anniversary?: string;
  notes?: string;
}

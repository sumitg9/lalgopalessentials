"use server";

import { CustomerService } from "../services/customer.service";
import { CustomerFilterParams, CustomerFormValues } from "@/types/customer.types";

export async function listCustomersAction(storeId: string, params: CustomerFilterParams) {
  return await CustomerService.listCustomers(storeId, params);
}

export async function getCustomerByIdAction(storeId: string, customerId: string) {
  return await CustomerService.getCustomerById(storeId, customerId);
}

export async function createCustomerAction(storeId: string, userId: string, input: CustomerFormValues) {
  return await CustomerService.createCustomer(storeId, userId, input);
}

export async function updateCustomerAction(storeId: string, userId: string, customerId: string, input: CustomerFormValues) {
  return await CustomerService.updateCustomer(storeId, userId, customerId, input);
}

export async function archiveCustomerAction(storeId: string, userId: string, customerId: string) {
  return await CustomerService.archiveCustomer(storeId, userId, customerId);
}

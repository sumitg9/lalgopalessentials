"use server";

import { POSService } from "../services/pos.service";
import { RegisterService } from "../services/register.service";
import { POSCheckoutInput, CashMovementInput } from "@/types/pos.types";

export async function completeSaleAction(input: POSCheckoutInput) {
  return await POSService.completeSale(input);
}

export async function getCurrentSessionSummaryAction(storeId: string, cashierId: string) {
  return await RegisterService.getCurrentSessionSummary(storeId, cashierId);
}

export async function openRegisterAction(storeId: string, cashierId: string, openingCash: number = 0, notes?: string) {
  return await RegisterService.openRegister(storeId, cashierId, openingCash, notes);
}

export async function closeRegisterAction(storeId: string, cashierId: string, closingCash: number = 0, notes?: string) {
  return await RegisterService.closeRegister(storeId, cashierId, closingCash, notes);
}

export async function addCashMovementAction(storeId: string, cashierId: string, input: CashMovementInput) {
  return await RegisterService.addCashMovement(storeId, cashierId, input);
}

export async function listTransactionsAction(storeId: string, params: any = {}) {
  return await POSService.listTransactions(storeId, params);
}

export async function getTransactionByIdAction(id: string, storeId: string) {
  return await POSService.getTransactionById(id, storeId);
}

export async function voidSaleAction(storeId: string, userId: string, orderId: string, reason: string) {
  return await POSService.voidSale(storeId, userId, orderId, reason);
}

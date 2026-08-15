"use server";

import { CouponService } from "../services/coupon.service";
import { ComboService } from "../services/combo.service";
import { CouponFormValues, ComboFormValues } from "@/types/promotions.types";

export async function listCouponsAction(storeId: string) {
  return await CouponService.listCoupons(storeId);
}

export async function createCouponAction(storeId: string, userId: string, input: CouponFormValues) {
  return await CouponService.createCoupon(storeId, userId, input);
}

export async function listCombosAction(storeId: string) {
  return await ComboService.listCombos(storeId);
}

export async function createComboAction(storeId: string, userId: string, input: ComboFormValues) {
  return await ComboService.createCombo(storeId, userId, input);
}

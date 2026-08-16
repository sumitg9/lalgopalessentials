"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { CouponService } from "../services/coupon.service";
import { ComboService } from "../services/combo.service";
import { DiscountService } from "../services/discount.service";
import { OfferProgramsService } from "../services/offer-programs.service";
import {
  CouponFormValues,
  ComboFormValues,
  DiscountFormValues,
  CashbackProgramConfig,
  LoyaltyProgramConfig,
} from "@/types/promotions.types";
import { resolveStoreId } from "@/lib/store-resolver";

async function getAuthUser() {
  try {
    const session = await getServerSession(authOptions);
    return {
      userId: session?.user?.id || "usr_admin",
      storeId: session?.user?.storeId || "cmsu2u68y0000r6yo5x12tu79",
    };
  } catch (_e) {
    return {
      userId: "usr_admin",
      storeId: "cmsu2u68y0000r6yo5x12tu79",
    };
  }
}

// ==========================================
// COUPON ACTIONS
// ==========================================

export async function listCouponsAction(storeId?: string) {
  const auth = await getAuthUser();
  const actualStoreId = await resolveStoreId(storeId || auth.storeId);
  return await CouponService.listCoupons(actualStoreId);
}

export async function createCouponAction(storeId: string, userId: string, input: CouponFormValues) {
  const auth = await getAuthUser();
  const actualStoreId = await resolveStoreId(storeId || auth.storeId);
  return await CouponService.createCoupon(actualStoreId, userId || auth.userId, input);
}

export async function updateCouponAction(storeId: string, userId: string, couponId: string, input: Partial<CouponFormValues>) {
  const auth = await getAuthUser();
  const actualStoreId = await resolveStoreId(storeId || auth.storeId);
  return await CouponService.updateCoupon(actualStoreId, userId || auth.userId, couponId, input);
}

export async function toggleCouponStatusAction(storeId: string, userId: string, couponId: string, isActive: boolean) {
  const auth = await getAuthUser();
  const actualStoreId = await resolveStoreId(storeId || auth.storeId);
  return await CouponService.toggleCouponStatus(actualStoreId, userId || auth.userId, couponId, isActive);
}

export async function deleteCouponAction(storeId: string, userId: string, couponId: string) {
  const auth = await getAuthUser();
  const actualStoreId = await resolveStoreId(storeId || auth.storeId);
  return await CouponService.deleteCoupon(actualStoreId, userId || auth.userId, couponId);
}

// ==========================================
// DISCOUNT & SPECIAL OFFER ACTIONS
// ==========================================

export async function listDiscountsAction(storeId?: string) {
  const auth = await getAuthUser();
  const actualStoreId = await resolveStoreId(storeId || auth.storeId);
  return await DiscountService.listDiscounts(actualStoreId);
}

export async function createDiscountAction(storeId: string, userId: string, input: DiscountFormValues) {
  const auth = await getAuthUser();
  const actualStoreId = await resolveStoreId(storeId || auth.storeId);
  return await DiscountService.createDiscount(actualStoreId, userId || auth.userId, input);
}

export async function updateDiscountAction(storeId: string, userId: string, discountId: string, input: Partial<DiscountFormValues>) {
  const auth = await getAuthUser();
  const actualStoreId = await resolveStoreId(storeId || auth.storeId);
  return await DiscountService.updateDiscount(actualStoreId, userId || auth.userId, discountId, input);
}

export async function toggleDiscountStatusAction(storeId: string, userId: string, discountId: string, isActive: boolean) {
  const auth = await getAuthUser();
  const actualStoreId = await resolveStoreId(storeId || auth.storeId);
  return await DiscountService.toggleDiscountStatus(actualStoreId, userId || auth.userId, discountId, isActive);
}

export async function deleteDiscountAction(storeId: string, userId: string, discountId: string) {
  const auth = await getAuthUser();
  const actualStoreId = await resolveStoreId(storeId || auth.storeId);
  return await DiscountService.deleteDiscount(actualStoreId, userId || auth.userId, discountId);
}

// ==========================================
// COMBO BUNDLE ACTIONS
// ==========================================

export async function listCombosAction(storeId?: string) {
  const auth = await getAuthUser();
  const actualStoreId = await resolveStoreId(storeId || auth.storeId);
  return await ComboService.listCombos(actualStoreId);
}

export async function createComboAction(storeId: string, userId: string, input: ComboFormValues) {
  const auth = await getAuthUser();
  const actualStoreId = await resolveStoreId(storeId || auth.storeId);
  return await ComboService.createCombo(actualStoreId, userId || auth.userId, input);
}

export async function toggleComboStatusAction(storeId: string, userId: string, comboId: string, isActive: boolean) {
  const auth = await getAuthUser();
  const actualStoreId = await resolveStoreId(storeId || auth.storeId);
  return await ComboService.toggleComboStatus(actualStoreId, userId || auth.userId, comboId, isActive);
}

export async function deleteComboAction(storeId: string, userId: string, comboId: string) {
  const auth = await getAuthUser();
  const actualStoreId = await resolveStoreId(storeId || auth.storeId);
  return await ComboService.deleteCombo(actualStoreId, userId || auth.userId, comboId);
}

// ==========================================
// CASHBACK & LOYALTY PROGRAM SETTINGS ACTIONS
// ==========================================

export async function getOfferProgramsSettingsAction(storeId?: string) {
  const auth = await getAuthUser();
  const actualStoreId = await resolveStoreId(storeId || auth.storeId);
  return await OfferProgramsService.getProgramSettings(actualStoreId);
}

export async function updateCashbackProgramAction(
  storeId: string,
  userId: string,
  config: Partial<CashbackProgramConfig>
) {
  const auth = await getAuthUser();
  const actualStoreId = await resolveStoreId(storeId || auth.storeId);
  return await OfferProgramsService.updateCashbackProgram(actualStoreId, userId || auth.userId, config);
}

export async function updateLoyaltyProgramAction(
  storeId: string,
  userId: string,
  config: Partial<LoyaltyProgramConfig>
) {
  const auth = await getAuthUser();
  const actualStoreId = await resolveStoreId(storeId || auth.storeId);
  return await OfferProgramsService.updateLoyaltyProgram(actualStoreId, userId || auth.userId, config);
}

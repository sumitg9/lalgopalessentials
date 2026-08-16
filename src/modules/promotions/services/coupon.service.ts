import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import {
  CouponValidationResult,
  CouponListItem,
  CouponFormValues,
} from "@/types/promotions.types";
import { AuditService } from "@/services/audit.service";

export class CouponService {
  /**
   * Normalizes coupon code (trim & uppercase e.g. " save100 " -> "SAVE100").
   */
  static normalizeCouponCode(code: string): string {
    if (!code) return "";
    return code.trim().toUpperCase();
  }

  /**
   * Validates a coupon code against cart subtotal, store ID, customer ID, date ranges, and usage limits.
   */
  static async validateCoupon(
    storeId: string,
    rawCode: string,
    cartSubtotal: number,
    customerId?: string | null
  ): Promise<CouponValidationResult> {
    const code = this.normalizeCouponCode(rawCode);
    if (!code) {
      return { valid: false, code: "", discountAmount: 0, errorCode: "COUPON_NOT_FOUND", message: "Coupon code is empty" };
    }

    // 1. Fetch Coupon Record
    const coupon = await prisma.coupon.findFirst({
      where: { storeId, code },
      include: {
        usages: true,
      },
    });

    if (!coupon) {
      return { valid: false, code, discountAmount: 0, errorCode: "COUPON_NOT_FOUND", message: `Coupon code "${code}" not found` };
    }

    if (!coupon.isActive) {
      return { valid: false, code, discountAmount: 0, errorCode: "COUPON_INACTIVE", message: `Coupon "${code}" is currently inactive` };
    }

    const now = new Date();
    if (now < coupon.startDate) {
      return { valid: false, code, discountAmount: 0, errorCode: "COUPON_NOT_STARTED", message: `Coupon "${code}" is not valid yet` };
    }
    if (now > coupon.endDate) {
      return { valid: false, code, discountAmount: 0, errorCode: "COUPON_EXPIRED", message: `Coupon "${code}" has expired` };
    }

    // 2. Minimum Order Purchase Check
    const minPurchase = Number(coupon.minPurchase);
    if (cartSubtotal < minPurchase) {
      return {
        valid: false,
        code,
        discountAmount: 0,
        minPurchase,
        errorCode: "MINIMUM_ORDER_NOT_MET",
        message: `Minimum purchase of ₹${minPurchase.toFixed(2)} is required to use coupon "${code}"`,
      };
    }

    // 3. Global Total Usage Limit Check
    if (coupon.usageLimit && coupon.usages.length >= coupon.usageLimit) {
      return {
        valid: false,
        code,
        discountAmount: 0,
        errorCode: "USAGE_LIMIT_REACHED",
        message: `Coupon "${code}" has reached its maximum total redemption limit`,
      };
    }

    // 4. Per Customer Usage Limit Check
    if (coupon.perCustomerLimit) {
      if (!customerId) {
        return {
          valid: false,
          code,
          discountAmount: 0,
          errorCode: "CUSTOMER_NOT_ELIGIBLE",
          message: `Coupon "${code}" requires a registered customer to be selected`,
        };
      }

      const customerUsageCount = coupon.usages.filter((u) => u.customerId === customerId).length;
      if (customerUsageCount >= coupon.perCustomerLimit) {
        return {
          valid: false,
          code,
          discountAmount: 0,
          errorCode: "CUSTOMER_LIMIT_REACHED",
          message: `You have already used coupon "${code}" the maximum allowed number of times (${coupon.perCustomerLimit})`,
        };
      }
    }

    // 5. Calculate Discount Amount
    const val = Number(coupon.value);
    let discountAmount = 0;

    if (coupon.type === "PERCENTAGE") {
      discountAmount = (cartSubtotal * val) / 100;
      if (coupon.maxDiscount) {
        const maxCap = Number(coupon.maxDiscount);
        discountAmount = Math.min(discountAmount, maxCap);
      }
    } else {
      // FIXED_AMOUNT
      discountAmount = Math.min(val, cartSubtotal);
    }

    return {
      valid: true,
      code,
      couponId: coupon.id,
      type: coupon.type as any,
      value: val,
      discountAmount,
      minPurchase,
      maxDiscount: coupon.maxDiscount ? Number(coupon.maxDiscount) : null,
      message: `Coupon "${code}" applied successfully! You saved ₹${discountAmount.toFixed(2)}`,
    };
  }

  /**
   * Retrieves all coupons for a store with live usage counts.
   */
  static async listCoupons(storeId: string): Promise<CouponListItem[]> {
    const records = await prisma.coupon.findMany({
      where: { storeId },
      orderBy: { createdAt: "desc" },
      include: {
        usages: { select: { id: true } },
      },
    });

    return records.map((c) => ({
      id: c.id,
      code: c.code,
      type: c.type as any,
      value: Number(c.value),
      minPurchase: Number(c.minPurchase),
      maxDiscount: c.maxDiscount ? Number(c.maxDiscount) : null,
      startDate: c.startDate.toISOString(),
      endDate: c.endDate.toISOString(),
      usageLimit: c.usageLimit,
      usageCount: c.usages.length,
      perCustomerLimit: c.perCustomerLimit,
      isActive: c.isActive,
      createdAt: c.createdAt.toISOString(),
    }));
  }

  /**
   * Creates a new coupon code.
   */
  static async createCoupon(storeId: string, userId: string, input: CouponFormValues) {
    const code = this.normalizeCouponCode(input.code);
    if (!code) throw new Error("Coupon code cannot be empty");

    const existing = await prisma.coupon.findUnique({
      where: { storeId_code: { storeId, code } },
    });

    if (existing) {
      throw new Error(`Coupon code "${code}" already exists for this store`);
    }

    const coupon = await prisma.coupon.create({
      data: {
        storeId,
        code,
        type: input.type,
        value: new Prisma.Decimal(input.value),
        minPurchase: new Prisma.Decimal(input.minPurchase || 0),
        maxDiscount: input.maxDiscount ? new Prisma.Decimal(input.maxDiscount) : null,
        startDate: new Date(input.startDate),
        endDate: new Date(input.endDate),
        usageLimit: input.usageLimit || null,
        perCustomerLimit: input.perCustomerLimit || 1,
        isActive: input.isActive ?? true,
      },
    });

    await AuditService.logSecurityEvent({
      storeId,
      userId,
      action: "COUPON_CREATE",
      entity: "Coupon",
      entityId: coupon.id,
      newValues: { code, type: input.type, value: input.value },
    });

    return coupon;
  }

  /**
   * Toggles active/inactive state of a coupon.
   */
  static async toggleCouponStatus(storeId: string, userId: string, couponId: string, isActive: boolean) {
    const coupon = await prisma.coupon.findFirst({
      where: { id: couponId, storeId },
    });

    if (!coupon) {
      throw new Error("Coupon not found");
    }

    const updated = await prisma.coupon.update({
      where: { id: couponId },
      data: { isActive },
    });

    await AuditService.logSecurityEvent({
      storeId,
      userId,
      action: "COUPON_STATUS_CHANGE",
      entity: "Coupon",
      entityId: couponId,
      newValues: { isActive, code: coupon.code },
    });

    return updated;
  }

  /**
   * Updates an existing coupon.
   */
  static async updateCoupon(storeId: string, userId: string, couponId: string, input: Partial<CouponFormValues>) {
    const coupon = await prisma.coupon.findFirst({
      where: { id: couponId, storeId },
    });

    if (!coupon) {
      throw new Error("Coupon not found");
    }

    const updated = await prisma.coupon.update({
      where: { id: couponId },
      data: {
        ...(input.type ? { type: input.type } : {}),
        ...(input.value !== undefined ? { value: new Prisma.Decimal(input.value) } : {}),
        ...(input.minPurchase !== undefined ? { minPurchase: new Prisma.Decimal(input.minPurchase) } : {}),
        ...(input.maxDiscount !== undefined ? { maxDiscount: input.maxDiscount ? new Prisma.Decimal(input.maxDiscount) : null } : {}),
        ...(input.startDate ? { startDate: new Date(input.startDate) } : {}),
        ...(input.endDate ? { endDate: new Date(input.endDate) } : {}),
        ...(input.usageLimit !== undefined ? { usageLimit: input.usageLimit } : {}),
        ...(input.perCustomerLimit !== undefined ? { perCustomerLimit: input.perCustomerLimit } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
    });

    await AuditService.logSecurityEvent({
      storeId,
      userId,
      action: "COUPON_UPDATE",
      entity: "Coupon",
      entityId: couponId,
      newValues: { code: coupon.code, ...input },
    });

    return updated;
  }

  /**
   * Deletes a coupon.
   */
  static async deleteCoupon(storeId: string, userId: string, couponId: string) {
    const coupon = await prisma.coupon.findFirst({
      where: { id: couponId, storeId },
      include: { usages: true },
    });

    if (!coupon) {
      throw new Error("Coupon not found");
    }

    if (coupon.usages.length > 0) {
      // Soft-disable if already used in past orders to preserve history
      return this.toggleCouponStatus(storeId, userId, couponId, false);
    }

    const deleted = await prisma.coupon.delete({
      where: { id: couponId },
    });

    await AuditService.logSecurityEvent({
      storeId,
      userId,
      action: "COUPON_DELETE",
      entity: "Coupon",
      entityId: couponId,
      oldValues: { code: coupon.code },
    });

    return deleted;
  }
}

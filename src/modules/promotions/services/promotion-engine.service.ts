import { Prisma } from "@prisma/client";
import { POSCartItem } from "@/types/pos.types";
import { PromotionPricingResult } from "@/types/promotions.types";
import { CouponService } from "./coupon.service";
import { ComboService } from "./combo.service";
import { calculateLineItemTotals } from "@/modules/pos/utils/pos-calculator";

export class PromotionEngine {
  /**
   * Complete Server-Side Authoritative Pricing & Promotion Calculation Engine Pipeline.
   * Client-provided prices or discounts are NEVER trusted.
   */
  static async calculateCartPricing(
    storeId: string,
    items: POSCartItem[],
    couponCode?: string | null,
    customerId?: string | null,
    manualCartDiscount: number = 0
  ): Promise<PromotionPricingResult> {
    let rawSubtotalDec = new Prisma.Decimal(0);
    let itemDiscountDec = new Prisma.Decimal(0);
    let taxTotalDec = new Prisma.Decimal(0);

    // 1. Calculate Line Item Base Totals & Item-level Discounts
    items.forEach((item) => {
      const line = calculateLineItemTotals(item.unitPrice, item.quantity, item.lineDiscount, item.taxRate);
      rawSubtotalDec = rawSubtotalDec.add(line.grossSubtotal);
      itemDiscountDec = itemDiscountDec.add(line.lineDiscount);
      taxTotalDec = taxTotalDec.add(line.lineTax);
    });

    const currentSubtotal = rawSubtotalDec.sub(itemDiscountDec).toNumber();

    // 2. Evaluate Combo Savings
    const comboRes = await ComboService.evaluateCartCombos(
      storeId,
      items.map((i) => ({ productId: i.productId, quantity: i.quantity, unitPrice: i.unitPrice }))
    );
    const comboDiscountDec = new Prisma.Decimal(comboRes.comboSavings);

    // 3. Validate & Calculate Coupon Discount
    let couponDiscountDec = new Prisma.Decimal(0);
    let appliedCoupon: string | null = null;

    if (couponCode && couponCode.trim()) {
      const couponVal = await CouponService.validateCoupon(storeId, couponCode, currentSubtotal, customerId);
      if (couponVal.valid) {
        couponDiscountDec = new Prisma.Decimal(couponVal.discountAmount);
        appliedCoupon = couponVal.code;
      }
    }

    const manualDiscountDec = new Prisma.Decimal(manualCartDiscount || 0);
    const orderLevelDiscountDec = comboDiscountDec.add(couponDiscountDec).add(manualDiscountDec);
    const totalDiscountDec = itemDiscountDec.add(orderLevelDiscountDec);

    const netBeforeTax = rawSubtotalDec.sub(totalDiscountDec);
    const taxableAmountDec = Math.max(0, netBeforeTax.toNumber()) > 0 ? netBeforeTax : new Prisma.Decimal(0);

    const rawTotalDec = taxableAmountDec.add(taxTotalDec);

    // Round Off to Nearest Integer
    const roundedInt = Math.round(rawTotalDec.toNumber());
    const roundOffDec = new Prisma.Decimal(roundedInt).sub(rawTotalDec);
    const grandTotalDec = new Prisma.Decimal(Math.max(0, roundedInt));

    const halfTax = taxTotalDec.div(2);

    const appliedPromotions = [];
    if (comboRes.comboSavings > 0) {
      appliedPromotions.push({
        id: "combo_savings",
        name: `Combo Savings (${comboRes.matchedCombos.join(", ")})`,
        discountAmount: comboRes.comboSavings,
      });
    }
    if (appliedCoupon && couponDiscountDec.gt(0)) {
      appliedPromotions.push({
        id: "coupon_applied",
        name: `Coupon Code (${appliedCoupon})`,
        discountAmount: couponDiscountDec.toNumber(),
      });
    }

    return {
      subtotal: rawSubtotalDec.toNumber(),
      itemDiscountTotal: itemDiscountDec.toNumber(),
      comboDiscountTotal: comboDiscountDec.toNumber(),
      couponDiscountTotal: couponDiscountDec.toNumber(),
      totalDiscount: totalDiscountDec.toNumber(),
      taxableAmount: taxableAmountDec.toNumber(),
      taxTotal: taxTotalDec.toNumber(),
      cgstTotal: halfTax.toNumber(),
      sgstTotal: halfTax.toNumber(),
      igstTotal: 0,
      roundOff: roundOffDec.toNumber(),
      grandTotal: grandTotalDec.toNumber(),
      appliedCouponCode: appliedCoupon,
      appliedPromotions,
    };
  }
}

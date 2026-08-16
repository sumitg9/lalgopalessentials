import { prisma } from "@/lib/prisma";
import { resolveStoreId } from "@/lib/store-resolver";
import { CouponService } from "@/modules/promotions/services/coupon.service";
import { CustomerOfferDto } from "@/types/portal.types";

export interface CustomerCouponCardDto {
  id: string;
  code: string;
  title: string;
  description: string;
  discountType: "PERCENTAGE" | "FIXED_AMOUNT";
  discountValue: number;
  discountDisplay: string;
  minPurchase: number;
  maxDiscount?: number | null;
  validTill: string;
  isExpired: boolean;
  usageLimitRemaining?: number | null;
  isEligible: boolean;
  ineligibilityReason?: string | null;
}

export interface CustomerComboOfferDto {
  id: string;
  name: string;
  sku: string;
  comboPrice: number;
  items: {
    productId: string;
    productName: string;
    quantity: number;
  }[];
  validTill?: string | null;
}

export class CustomerPromotionsService {
  /**
   * Retrieves active, customer-visible coupons with eligibility evaluation.
   */
  static async getCustomerCoupons(
    customerId: string,
    storeId: string
  ): Promise<CustomerCouponCardDto[]> {
    const actualStoreId = await resolveStoreId(storeId);
    const now = new Date();

    const coupons = await prisma.coupon.findMany({
      where: {
        storeId: actualStoreId,
        isActive: true,
        endDate: { gte: now },
      },
      orderBy: { createdAt: "desc" },
      include: {
        usages: true,
      },
    });

    return coupons.map((c) => {
      const isExpired = now > c.endDate;
      const totalUsed = c.usages.length;
      const isTotalLimitReached = c.usageLimit ? totalUsed >= c.usageLimit : false;

      const customerUsageCount = c.usages.filter((u) => u.customerId === customerId).length;
      const isCustomerLimitReached = c.perCustomerLimit
        ? customerUsageCount >= c.perCustomerLimit
        : false;

      let isEligible = !isExpired && !isTotalLimitReached && !isCustomerLimitReached;
      let ineligibilityReason: string | null = null;

      if (isTotalLimitReached) {
        ineligibilityReason = "Global redemption limit reached";
      } else if (isCustomerLimitReached) {
        ineligibilityReason = `Already redeemed maximum allowed times (${c.perCustomerLimit})`;
      }

      const discountVal = Number(c.value);
      const discountDisplay =
        c.type === "PERCENTAGE" ? `${discountVal}% OFF` : `₹${discountVal.toFixed(2)} OFF`;

      const usageLimitRemaining = c.perCustomerLimit
        ? Math.max(0, c.perCustomerLimit - customerUsageCount)
        : null;

      return {
        id: c.id,
        code: c.code,
        title: `${discountDisplay} on orders above ₹${Number(c.minPurchase).toFixed(0)}`,
        description: `Get ${discountDisplay} on your essentials shopping with min spend of ₹${Number(c.minPurchase).toFixed(0)}.`,
        discountType: c.type as "PERCENTAGE" | "FIXED_AMOUNT",
        discountValue: discountVal,
        discountDisplay,
        minPurchase: Number(c.minPurchase),
        maxDiscount: c.maxDiscount ? Number(c.maxDiscount) : null,
        validTill: c.endDate.toISOString(),
        isExpired,
        usageLimitRemaining,
        isEligible,
        ineligibilityReason,
      };
    });
  }

  /**
   * Retrieves active customer-facing combo bundles and special offers.
   */
  static async getCustomerCombosAndOffers(storeId: string): Promise<{
    combos: CustomerComboOfferDto[];
    specialOffers: CustomerOfferDto[];
  }> {
    const actualStoreId = await resolveStoreId(storeId);
    const now = new Date();

    // 1. Fetch Combos
    const comboRecords = await prisma.combo.findMany({
      where: {
        storeId: actualStoreId,
        isActive: true,
        OR: [{ endDate: null }, { endDate: { gte: now } }],
      },
      include: {
        items: {
          include: {
            product: { select: { name: true } },
          },
        },
      },
    });

    const combos: CustomerComboOfferDto[] = comboRecords.map((c) => ({
      id: c.id,
      name: c.name,
      sku: c.sku,
      comboPrice: Number(c.price),
      items: c.items.map((i) => ({
        productId: i.productId,
        productName: i.product.name,
        quantity: Number(i.quantity),
      })),
      validTill: c.endDate ? c.endDate.toISOString() : null,
    }));

    // 2. Fetch Featured Special Store Offers
    const specialOffers: CustomerOfferDto[] = [
      {
        id: "offer_free_shipping",
        title: "Free Doorstep Delivery",
        description: "Enjoy 100% Free Doorstep Delivery on all grocery & essentials orders of ₹500 and above in Siliguri.",
        discountType: "FIXED_AMOUNT",
        discountValue: 40,
        minPurchase: 500,
        validTill: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        isCoupon: false,
      },
      {
        id: "offer_loyalty_boost",
        title: "Loyalty Cashback Boost",
        description: "Earn 1 Reward Point per ₹100 spent plus 5% instant wallet cashback on orders above ₹500.",
        discountType: "PERCENTAGE",
        discountValue: 5,
        minPurchase: 500,
        validTill: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
        isCoupon: false,
      },
    ];

    return { combos, specialOffers };
  }

  /**
   * Authoritatively validates a coupon for a customer subtotal.
   */
  static async validateCoupon(
    customerId: string,
    storeId: string,
    rawCode: string,
    cartSubtotal: number
  ) {
    const actualStoreId = await resolveStoreId(storeId);
    return CouponService.validateCoupon(actualStoreId, rawCode, cartSubtotal, customerId);
  }
}

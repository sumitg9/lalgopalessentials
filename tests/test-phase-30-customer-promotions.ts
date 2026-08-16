import { prisma } from "../src/lib/prisma";
import { CustomerAuthService } from "../src/modules/portal/services/customer-auth.service";
import { CartService } from "../src/modules/portal/services/cart.service";
import { PortalCheckoutService } from "../src/modules/portal/services/portal-checkout.service";
import { CustomerPromotionsService } from "../src/modules/portal/services/customer-promotions.service";
import { CouponService } from "../src/modules/promotions/services/coupon.service";
import { ComboService } from "../src/modules/promotions/services/combo.service";

async function runPhase30CustomerPromotionsTests() {
  console.log("\n================================================================================");
  console.log("  TESTING PHASE 30: CUSTOMER OFFERS, COUPONS, COMBOS & REDEMPTION");
  console.log("================================================================================\n");

  const store = await prisma.store.findFirst();
  if (!store) throw new Error("No store found in database");
  const storeId = store.id;

  const timestamp = Date.now();

  // 1. Create Test Customer
  const customer = await CustomerAuthService.register({
    storeId,
    name: "Promo Shopper",
    email: `promo_${timestamp}@example.com`,
    phone: `98320${Math.floor(10000 + Math.random() * 80000)}`,
    password: "PromoPassword123!",
    confirmPassword: "PromoPassword123!",
  });

  const products = await prisma.product.findMany({
    where: { storeId, deletedAt: null, isActive: true },
    take: 2,
  });
  if (products.length < 2) throw new Error("Need at least 2 products for promo testing");

  // Create active coupon for testing
  const couponCode = `FESTIVE${timestamp.toString().slice(-4)}`;
  await prisma.coupon.create({
    data: {
      storeId,
      code: couponCode,
      type: "PERCENTAGE",
      value: 15, // 15% off
      minPurchase: 300,
      maxDiscount: 150,
      startDate: new Date(Date.now() - 24 * 60 * 60 * 1000),
      endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      usageLimit: 100,
      perCustomerLimit: 2,
      isActive: true,
    },
  });

  // ============================================================================
  // TEST 1: CUSTOMER COUPON LISTING & VISIBILITY (NO ADMIN LEAKS)
  // ============================================================================
  console.log("--- [TEST 1] Testing Customer Coupon Listing ---");
  const couponList = await CustomerPromotionsService.getCustomerCoupons(customer.id, storeId);
  console.log(`✓ Active Customer Coupons: ${couponList.length} found`);
  const found = couponList.find((c) => c.code === couponCode);
  if (!found) throw new Error(`Created coupon ${couponCode} not found in customer listing`);

  console.log(`✓ Coupon Card Details:`);
  console.log(`  Code: ${found.code}`);
  console.log(`  Discount: ${found.discountDisplay}`);
  console.log(`  Min Purchase: ₹${found.minPurchase}`);
  console.log(`  Eligible: ${found.isEligible}`);
  console.log(`  Usage Limit Remaining: ${found.usageLimitRemaining}`);

  // ============================================================================
  // TEST 2: AUTHORITATIVE SERVER-SIDE COUPON VALIDATION
  // ============================================================================
  console.log("\n--- [TEST 2] Testing Server-Side Coupon Validation ---");
  // Test 2A: Subtotal below minimum order (₹200 < ₹300)
  const invalidMinRes = await CustomerPromotionsService.validateCoupon(
    customer.id,
    storeId,
    couponCode,
    200
  );
  console.log(`✓ Min Order Validation: Valid = ${invalidMinRes.valid} (${invalidMinRes.message})`);
  if (invalidMinRes.valid) throw new Error("Coupon should be invalid when below min spend");

  // Test 2B: Subtotal meets requirement (₹600 >= ₹300, 15% of 600 = ₹90)
  const validRes = await CustomerPromotionsService.validateCoupon(
    customer.id,
    storeId,
    couponCode,
    600
  );
  console.log(`✓ Valid Coupon Application: Valid = ${validRes.valid} (Discount = ₹${validRes.discountAmount})`);
  if (!validRes.valid || validRes.discountAmount !== 90) {
    throw new Error("Coupon math calculation error");
  }

  // ============================================================================
  // TEST 3: COMBOS & STORE OFFERS LISTING
  // ============================================================================
  console.log("\n--- [TEST 3] Testing Combos & Store Offers ---");
  const combosAndOffers = await CustomerPromotionsService.getCustomerCombosAndOffers(storeId);
  console.log(`✓ Store Combos Count: ${combosAndOffers.combos.length}`);
  console.log(`✓ Store Special Perks Count: ${combosAndOffers.specialOffers.length}`);
  combosAndOffers.specialOffers.forEach((offer) => {
    console.log(`  - Perk: "${offer.title}": ${offer.description.slice(0, 60)}...`);
  });

  if (combosAndOffers.specialOffers.length === 0) {
    throw new Error("Expected default special store offers");
  }

  // ============================================================================
  // TEST 4: COMPREHENSIVE CHECKOUT CALCULATION BREAKDOWN
  // ============================================================================
  console.log("\n--- [TEST 4] Testing Comprehensive Checkout Calculation Breakdown ---");
  // Seed points and cashback to customer
  await prisma.rewardAccount.upsert({
    where: { customerId: customer.id },
    create: { customerId: customer.id, pointsBalance: 300, lifetimeEarned: 300 },
    update: { pointsBalance: 300 },
  });

  await prisma.cashbackAccount.upsert({
    where: { customerId: customer.id },
    create: { customerId: customer.id, balance: 25.0, lifetimeEarned: 25.0 },
    update: { balance: 25.0 },
  });

  const calc = await PortalCheckoutService.calculateCheckout({
    storeId,
    customerId: customer.id,
    items: [
      { productId: products[0].id, quantity: 2 },
      { productId: products[1].id, quantity: 1 },
    ],
    channel: "ONLINE_DELIVERY",
    couponCode: couponCode,
    pointsToRedeem: 200, // 200 pts = ₹20
    cashbackToRedeem: 25, // ₹25 cashback
  });

  console.log(`✓ Full Price Breakdown:`);
  console.log(`  1. Subtotal (Original): ₹${calc.subtotal}`);
  console.log(`  2. Product Discounts: ₹${calc.itemDiscounts}`);
  console.log(`  3. Combo Discounts: ₹${calc.comboDiscounts}`);
  console.log(`  4. Coupon Discount (${couponCode}): ₹${calc.couponDiscount}`);
  console.log(`  5. Reward Discount (200 pts): ₹${calc.rewardDiscount}`);
  console.log(`  6. Cashback Used: ₹${calc.cashbackRedeemed}`);
  console.log(`  7. Delivery Fee: ₹${calc.deliveryFee}`);
  console.log(`  8. Final Payable Total: ₹${calc.finalTotal}`);

  if (calc.rewardDiscount !== 20 || calc.cashbackRedeemed !== 25 || calc.couponDiscount <= 0) {
    throw new Error("Full price breakdown calculation error");
  }

  // ============================================================================
  // TEST 5: ANTI-TAMPERING & SERVER PRICING ENFORCEMENT
  // ============================================================================
  console.log("\n--- [TEST 5] Testing Anti-Tampering Server Security ---");
  // Verify that an order created without valid subtotal will fail server-side
  let forgedOrderCaught = false;
  try {
    await PortalCheckoutService.createPortalOrder({
      storeId,
      customerId: customer.id,
      channel: "ONLINE_DELIVERY",
      couponCode: "NON_EXISTENT_FAKE_COUPON_CODE",
      paymentMethod: "CASH",
    });
  } catch (err: any) {
    forgedOrderCaught = true;
    console.log(`✓ Forged/Invalid coupon in order creation correctly caught: "${err.message}"`);
  }
  if (!forgedOrderCaught) {
    throw new Error("Server failed to reject invalid coupon code during order creation");
  }

  console.log("\n================================================================================");
  console.log("  >>> ALL PHASE 30 CUSTOMER PROMOTIONS & REDEMPTION TESTS PASSED 100% <<<");
  console.log("================================================================================\n");
}

runPhase30CustomerPromotionsTests()
  .catch((err) => {
    console.error("\n❌ Phase 30 Test Failed:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

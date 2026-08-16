import { prisma } from "../src/lib/prisma";
import {
  listCouponsAction,
  createCouponAction,
  toggleCouponStatusAction,
  deleteCouponAction,
  listDiscountsAction,
  createDiscountAction,
  toggleDiscountStatusAction,
  deleteDiscountAction,
  listCombosAction,
  createComboAction,
  toggleComboStatusAction,
  deleteComboAction,
  getOfferProgramsSettingsAction,
  updateCashbackProgramAction,
  updateLoyaltyProgramAction,
} from "../src/modules/promotions/actions/promotions.actions";
import { CouponService } from "../src/modules/promotions/services/coupon.service";
import { DiscountService } from "../src/modules/promotions/services/discount.service";
import { ComboService } from "../src/modules/promotions/services/combo.service";
import { OfferProgramsService } from "../src/modules/promotions/services/offer-programs.service";

async function main() {
  console.log("================================================================================");
  console.log(">>> STARTING PROMOTIONS, COUPONS, DISCOUNTS & CASHBACK MANAGEMENT TEST SUITE <<<");
  console.log("================================================================================\n");

  const store = await prisma.store.findFirst();
  if (!store) throw new Error("No store found");
  const storeId = store.id;
  const user = await prisma.user.findFirst();
  const userId = user ? user.id : "usr_admin";
  const customer = await prisma.customer.findFirst({ where: { storeId } });
  const customerId = customer ? customer.id : undefined;

  // --- 1. TEST COUPON CREATION, TOGGLE & VALIDATION ---
  console.log("--- [TEST 1] Coupon Code Creation & Active Toggle ---");
  const testCode = `TESTPROMO${Date.now()}`;
  const coupon = await createCouponAction(storeId, userId, {
    code: testCode,
    type: "FIXED_AMOUNT",
    value: 50,
    minPurchase: 200,
    startDate: new Date(Date.now() - 3600000).toISOString(),
    endDate: new Date(Date.now() + 86400000).toISOString(),
    perCustomerLimit: 5,
    isActive: true,
  });
  console.log(`✓ Created coupon: ${coupon.code}, isActive: ${coupon.isActive}`);

  // Test active validation
  let valRes = await CouponService.validateCoupon(storeId, testCode, 300, customerId);
  console.log(`✓ Validation when ACTIVE: valid=${valRes.valid}, discount=₹${valRes.discountAmount}`);
  if (!valRes.valid) throw new Error(`Expected coupon to be valid when active: ${valRes.message}`);

  // Toggle OFF
  const disabledCoupon = await toggleCouponStatusAction(storeId, userId, coupon.id, false);
  console.log(`✓ Toggled coupon to OFF: isActive=${disabledCoupon.isActive}`);

  // Test inactive validation
  valRes = await CouponService.validateCoupon(storeId, testCode, 300, customerId);
  console.log(`✓ Validation when INACTIVE: valid=${valRes.valid}, errorCode=${valRes.errorCode}`);
  if (valRes.valid) throw new Error("Expected coupon to fail validation when disabled");

  // Toggle ON again
  const reenabledCoupon = await toggleCouponStatusAction(storeId, userId, coupon.id, true);
  console.log(`✓ Re-enabled coupon: isActive=${reenabledCoupon.isActive}`);

  // Clean up coupon
  await deleteCouponAction(storeId, userId, coupon.id);
  console.log(`✓ Deleted test coupon`);

  // --- 2. TEST STOREWIDE DISCOUNTS & SPECIAL OFFERS ---
  console.log("\n--- [TEST 2] Storewide Discounts & Special Offers Management ---");
  const discount = await createDiscountAction(storeId, userId, {
    name: "Monsoon Festival 10% Off",
    type: "PERCENTAGE",
    value: 10,
    priority: 5,
    startDate: new Date().toISOString(),
    endDate: new Date(Date.now() + 86400000).toISOString(),
    isActive: true,
  });
  console.log(`✓ Created discount offer: ${discount.name}, isActive: ${discount.isActive}`);

  // Toggle discount OFF
  const disabledDiscount = await toggleDiscountStatusAction(storeId, userId, discount.id, false);
  console.log(`✓ Toggled discount to OFF: isActive=${disabledDiscount.isActive}`);
  if (disabledDiscount.isActive) throw new Error("Expected discount to be inactive");

  // Toggle discount ON
  const enabledDiscount = await toggleDiscountStatusAction(storeId, userId, discount.id, true);
  console.log(`✓ Toggled discount back to ON: isActive=${enabledDiscount.isActive}`);

  // List discounts
  const allDiscounts = await listDiscountsAction(storeId);
  console.log(`✓ Listed ${allDiscounts.length} discount offers`);

  // Delete discount
  await deleteDiscountAction(storeId, userId, discount.id);
  console.log(`✓ Cleaned up test discount`);

  // --- 3. TEST COMBO BUNDLES ENABLE / DISABLE ---
  console.log("\n--- [TEST 3] Combo Bundles Management & Toggle ---");
  const product = await prisma.product.findFirst({ where: { storeId } });
  if (product) {
    const testComboSku = `CB-TEST-${Date.now()}`;
    const combo = await createComboAction(storeId, userId, {
      name: "Breakfast Special Combo",
      sku: testComboSku,
      price: 199,
      isActive: true,
      items: [{ productId: product.id, quantity: 2 }],
    });
    console.log(`✓ Created combo: ${combo.name}, isActive: ${combo.isActive}`);

    // Toggle Combo OFF
    const disabledCombo = await toggleComboStatusAction(storeId, userId, combo.id, false);
    console.log(`✓ Toggled combo to OFF: isActive=${disabledCombo.isActive}`);
    if (disabledCombo.isActive) throw new Error("Expected combo to be disabled");

    // Toggle Combo ON
    const enabledCombo = await toggleComboStatusAction(storeId, userId, combo.id, true);
    console.log(`✓ Toggled combo back to ON: isActive=${enabledCombo.isActive}`);

    // Delete Combo
    await deleteComboAction(storeId, userId, combo.id);
    console.log(`✓ Cleaned up test combo`);
  }

  // --- 4. TEST CASHBACK & LOYALTY PROGRAM SETTINGS ---
  console.log("\n--- [TEST 4] Storewide Cashback & Loyalty Programs Settings ---");
  const initialSettings = await getOfferProgramsSettingsAction(storeId);
  console.log(`✓ Current Settings: Cashback enabled=${initialSettings.cashback.isEnabled} (${initialSettings.cashback.percentage}%), Loyalty enabled=${initialSettings.loyalty.isEnabled}`);

  // Disable Cashback
  const updatedCb = await updateCashbackProgramAction(storeId, userId, {
    isEnabled: false,
    percentage: 7.5,
    minOrderAmount: 400,
    maxCashbackPerOrder: 150,
  });
  console.log(`✓ Updated Cashback: isEnabled=${updatedCb.isEnabled}, rate=${updatedCb.percentage}%, min=₹${updatedCb.minOrderAmount}, max=₹${updatedCb.maxCashbackPerOrder}`);

  // Re-fetch to verify persistence in database
  const fetchedSettings = await getOfferProgramsSettingsAction(storeId);
  if (fetchedSettings.cashback.isEnabled !== false || fetchedSettings.cashback.percentage !== 7.5) {
    throw new Error("Cashback settings persistence failed");
  }
  console.log("✓ Cashback store setting verified successfully in DB!");

  // Restore defaults
  await updateCashbackProgramAction(storeId, userId, {
    isEnabled: true,
    percentage: 5.0,
    minOrderAmount: 500,
    maxCashbackPerOrder: 100,
  });
  console.log("✓ Restored default cashback settings (5% on >₹500)");

  console.log("\n================================================================================");
  console.log(">>> ALL PROMOTIONS, OFFERS, CASHBACK & DISCOUNT TESTS PASSED 100% <<<");
  console.log("================================================================================");
}

main()
  .catch((e) => {
    console.error("Test failed with error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

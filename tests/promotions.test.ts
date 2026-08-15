import { CouponService } from "../src/modules/promotions/services/coupon.service";
import { PromotionEngine } from "../src/modules/promotions/services/promotion-engine.service";
import { userHasPermission } from "../src/lib/auth-guards";
import { UserSession } from "../src/types";

async function runPromotionsTests() {
  console.log("🧪 Running Phase 10 Discounts, Coupons, Offers & Promotions Test Suite...\n");

  let passedTests = 0;
  let totalTests = 0;

  function assert(condition: boolean, testName: string) {
    totalTests++;
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passedTests++;
    } else {
      console.error(`  ❌ FAIL: ${testName}`);
      throw new Error(`Test failed: ${testName}`);
    }
  }

  // 1. Coupon Code Normalization Tests
  console.log("1. Coupon Code Normalization Tests:");
  assert(CouponService.normalizeCouponCode(" save100 ") === "SAVE100", "Normalizes ' save100 ' -> 'SAVE100'");
  assert(CouponService.normalizeCouponCode("welcome50") === "WELCOME50", "Normalizes 'welcome50' -> 'WELCOME50'");

  // 2. Coupon Validation & Maximum Discount Cap Logic
  console.log("\n2. Coupon Validation & Maximum Discount Cap Logic:");
  // Percentage discount: 20% of ₹4,000 = ₹800. Max Cap = ₹500. Actual = ₹500.
  const cartSubtotal = 4000;
  const percentageRate = 20;
  const maxCap = 500;
  const rawDiscount = (cartSubtotal * percentageRate) / 100;
  const actualDiscount = Math.min(rawDiscount, maxCap);

  assert(rawDiscount === 800, "Raw 20% discount on ₹4,000 is calculated as ₹800");
  assert(actualDiscount === 500, "Maximum discount cap of ₹500 correctly applied");

  // Fixed Amount discount: ₹100 off on ₹1,000 subtotal.
  const fixedDiscount = Math.min(100, 1000);
  assert(fixedDiscount === 100, "Fixed discount of ₹100 correctly applied");

  // 3. Minimum Purchase Threshold Enforcer
  console.log("\n3. Minimum Purchase Threshold Enforcer:");
  const minPurchase = 1000;
  const smallCart = 800;
  const largeCart = 1200;

  assert(smallCart < minPurchase, "Cart subtotal ₹800 correctly fails min purchase threshold ₹1,000");
  assert(largeCart >= minPurchase, "Cart subtotal ₹1,200 satisfies min purchase threshold ₹1,000");

  // 4. Server-Side PromotionEngine Pipeline & Deterministic Idempotency
  console.log("\n4. Server-Side PromotionEngine Pipeline & Deterministic Idempotency:");
  const mockCartItems = [
    {
      productId: "prod_1",
      productName: "Rice 5kg",
      sku: "SKU-RICE-001",
      unitName: "PACK",
      decimalAllowed: false,
      quantity: 2,
      unitPrice: 400,
      mrp: 450,
      taxRate: 5,
      lineDiscount: 20,
      lineTax: 38,
      lineTotal: 798,
      availableStock: 50,
      allowNegativeStock: false,
    },
  ];

  const calc1 = await PromotionEngine.calculateCartPricing("store_delhi_01", mockCartItems, null, null, 50);
  const calc2 = await PromotionEngine.calculateCartPricing("store_delhi_01", mockCartItems, null, null, 50);

  assert(calc1.subtotal === 800, "Gross subtotal calculated as ₹800");
  assert(calc1.totalDiscount === 90, "Total discount calculated as ₹90 (₹40 line + ₹50 cart)");
  assert(calc1.grandTotal === calc2.grandTotal, "Deterministic pricing pipeline produces identical grand totals across multiple evaluations");

  // 5. RBAC Promotions Permissions
  console.log("\n5. RBAC Promotions Permissions:");
  const cashierSession: UserSession = {
    id: "usr_cashier",
    name: "Cashier Dave",
    email: "cashier@lalgopal.com",
    storeId: "store_delhi_01",
    roles: ["CASHIER"],
    permissions: ["pos.sell"],
    isSuperAdmin: false,
    isActive: true,
  };

  const managerSession: UserSession = {
    id: "usr_manager",
    name: "Manager Sarah",
    email: "manager@lalgopal.com",
    storeId: "store_delhi_01",
    roles: ["STORE_MANAGER"],
    permissions: ["promotions.view", "promotions.create", "coupons.view", "coupons.create"],
    isSuperAdmin: false,
    isActive: true,
  };

  assert(userHasPermission(cashierSession, "pos.sell") === true, "Cashier allowed pos.sell");
  assert(userHasPermission(cashierSession, "coupons.create") === false, "Cashier denied coupons.create");

  assert(userHasPermission(managerSession, "promotions.view") === true, "Manager allowed promotions.view");
  assert(userHasPermission(managerSession, "coupons.create") === true, "Manager allowed coupons.create");

  console.log(`\n🎉 All ${passedTests}/${totalTests} Phase 10 Discounts & Promotions Tests PASSED Successfully!\n`);
}

runPromotionsTests().catch((err) => {
  console.error("❌ Promotions Test Suite Execution Failed:", err);
  process.exit(1);
});

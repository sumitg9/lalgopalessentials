import { prisma } from "../src/lib/prisma";
import { CustomerAuthService } from "../src/modules/portal/services/customer-auth.service";
import { CartService } from "../src/modules/portal/services/cart.service";
import { AddressService } from "../src/modules/portal/services/address.service";
import { PortalCheckoutService } from "../src/modules/portal/services/portal-checkout.service";
import { PortalOrderService } from "../src/modules/portal/services/portal-order.service";
import { CustomerRewardsService } from "../src/modules/portal/services/customer-rewards.service";
import { LoyaltyService } from "../src/modules/loyalty/services/loyalty.service";
import { CashbackService } from "../src/modules/rewards/services/cashback.service";

async function runPhase29CustomerRewardsTests() {
  console.log("\n================================================================================");
  console.log("  TESTING PHASE 29: CUSTOMER REWARDS, CASHBACK WALLET & ANTI-FRAUD");
  console.log("================================================================================\n");

  const store = await prisma.store.findFirst();
  if (!store) throw new Error("No store found in database");
  const storeId = store.id;

  const timestamp = Date.now();

  // 1. Create Customer Alpha
  const customerAlpha = await CustomerAuthService.register({
    storeId,
    name: "Alpha Loyalty Member",
    email: `alpha_loyalty_${timestamp}@example.com`,
    phone: `98320${Math.floor(10000 + Math.random() * 80000)}`,
    password: "AlphaPass123!",
    confirmPassword: "AlphaPass123!",
  });

  // 2. Create Customer Beta
  const customerBeta = await CustomerAuthService.register({
    storeId,
    name: "Beta Loyalty Member",
    email: `beta_loyalty_${timestamp}@example.com`,
    phone: `98320${Math.floor(10000 + Math.random() * 80000)}`,
    password: "BetaPass123!",
    confirmPassword: "BetaPass123!",
  });

  // Seed 400 loyalty points and ₹45 cashback to Alpha
  await prisma.rewardAccount.upsert({
    where: { customerId: customerAlpha.id },
    create: { customerId: customerAlpha.id, pointsBalance: 400, lifetimeEarned: 400 },
    update: { pointsBalance: 400, lifetimeEarned: 400 },
  });

  await prisma.cashbackAccount.upsert({
    where: { customerId: customerAlpha.id },
    create: { customerId: customerAlpha.id, balance: 45.0, lifetimeEarned: 45.0 },
    update: { balance: 45.0, lifetimeEarned: 45.0 },
  });

  // ============================================================================
  // TEST 1: REWARDS DASHBOARD DATA & MONETARY CONVERSION
  // ============================================================================
  console.log("--- [TEST 1] Testing Rewards Dashboard & Monetary Conversion ---");
  const rewardsDashAlpha = await CustomerRewardsService.getRewardsDashboardData(customerAlpha.id, storeId);
  console.log(`✓ Rewards Dashboard Alpha:`);
  console.log(`  Points Balance: ${rewardsDashAlpha.pointsBalance} pts`);
  console.log(`  Monetary Value: ₹${rewardsDashAlpha.monetaryValue.toFixed(2)} (100 pts = ₹10)`);
  console.log(`  Lifetime Earned: ${rewardsDashAlpha.lifetimeEarned} pts`);
  console.log(`  Tier: ${rewardsDashAlpha.tierName}`);

  if (rewardsDashAlpha.pointsBalance !== 400 || rewardsDashAlpha.monetaryValue !== 40.0) {
    throw new Error("Rewards monetary conversion error");
  }

  // ============================================================================
  // TEST 2: CASHBACK WALLET DASHBOARD & LEDGER
  // ============================================================================
  console.log("\n--- [TEST 2] Testing Cashback Wallet Dashboard & Ledger ---");
  const cashbackDashAlpha = await CustomerRewardsService.getCashbackDashboardData(customerAlpha.id);
  console.log(`✓ Cashback Dashboard Alpha:`);
  console.log(`  Available Wallet Balance: ₹${cashbackDashAlpha.availableBalance.toFixed(2)}`);
  console.log(`  Lifetime Earned: ₹${cashbackDashAlpha.lifetimeEarned.toFixed(2)}`);
  console.log(`  Lifetime Used: ₹${cashbackDashAlpha.lifetimeUsed.toFixed(2)}`);

  if (cashbackDashAlpha.availableBalance !== 45.0) {
    throw new Error("Cashback balance mismatch");
  }

  // ============================================================================
  // TEST 3: ANTI-FRAUD & REDEMPTION BOUNDARY VALIDATION
  // ============================================================================
  console.log("\n--- [TEST 3] Testing Anti-Fraud & Boundary Rules ---");
  const products = await prisma.product.findMany({
    where: { storeId, deletedAt: null, isActive: true },
    take: 1,
  });
  if (products.length === 0) throw new Error("Need product for checkout testing");

  await CartService.addItem(storeId, customerAlpha.id, products[0].id, null, 1);

  // Test 3A: Attempt to redeem < 100 points (Should be rejected or set to 0)
  const sub100Calc = await PortalCheckoutService.calculateCheckout({
    storeId,
    customerId: customerAlpha.id,
    items: [{ productId: products[0].id, quantity: 1 }],
    channel: "ONLINE_PICKUP",
    pointsToRedeem: 50, // Below 100 threshold
  });
  console.log(`✓ Sub-100 Points Attempt: Redeemed = ${sub100Calc.rewardPointsRedeemed} pts (₹${sub100Calc.rewardDiscount} discount)`);
  if (sub100Calc.rewardPointsRedeemed !== 0 || sub100Calc.rewardDiscount !== 0) {
    throw new Error("Sub-100 points redemption must not yield discounts");
  }

  // Test 3B: Attempt to redeem more points than available
  const excessivePtsCalc = await PortalCheckoutService.calculateCheckout({
    storeId,
    customerId: customerAlpha.id,
    items: [{ productId: products[0].id, quantity: 1 }],
    channel: "ONLINE_PICKUP",
    pointsToRedeem: 99999, // Customer only has 400
  });
  console.log(`✓ Excessive Points Attempt Capped: Capped to ${excessivePtsCalc.rewardPointsRedeemed} pts (Max available: 400)`);
  if (excessivePtsCalc.rewardPointsRedeemed > 400) {
    throw new Error("Redemption exceeded customer point balance");
  }

  // Test 3C: Attempt to redeem more cashback than available
  const excessiveCbCalc = await PortalCheckoutService.calculateCheckout({
    storeId,
    customerId: customerAlpha.id,
    items: [{ productId: products[0].id, quantity: 1 }],
    channel: "ONLINE_PICKUP",
    cashbackToRedeem: 5000, // Customer only has ₹45
  });
  console.log(`✓ Excessive Cashback Attempt Capped: Capped to ₹${excessiveCbCalc.cashbackRedeemed} (Max available: ₹45)`);
  if (excessiveCbCalc.cashbackRedeemed > 45) {
    throw new Error("Cashback redemption exceeded wallet balance");
  }

  // ============================================================================
  // TEST 4: MULTI-TENANT ISOLATION (BETA CANNOT SEE OR USE ALPHA'S BALANCES)
  // ============================================================================
  console.log("\n--- [TEST 4] Testing Multi-Tenant Balance Isolation ---");
  const rewardsDashBeta = await CustomerRewardsService.getRewardsDashboardData(customerBeta.id, storeId);
  const cashbackDashBeta = await CustomerRewardsService.getCashbackDashboardData(customerBeta.id);

  console.log(`✓ Customer Beta Points: ${rewardsDashBeta.pointsBalance} pts (Alpha has 400)`);
  console.log(`✓ Customer Beta Cashback: ₹${cashbackDashBeta.availableBalance} (Alpha has ₹45)`);

  if (rewardsDashBeta.pointsBalance !== 0 || cashbackDashBeta.availableBalance !== 0) {
    throw new Error("Cross-customer balance isolation failure");
  }

  // ============================================================================
  // TEST 5: ORDER REDEMPTION & REVERSAL ON ORDER CANCELLATION
  // ============================================================================
  console.log("\n--- [TEST 5] Testing Order Redemption & Reversal on Cancellation ---");
  // Place order with 200 pts and ₹20 cashback
  const orderWithRewards = await PortalCheckoutService.createPortalOrder({
    storeId,
    customerId: customerAlpha.id,
    channel: "ONLINE_PICKUP",
    pointsToRedeem: 200,
    cashbackToRedeem: 20,
    paymentMethod: "CASH",
  });

  const rewardsAfterOrder = await CustomerRewardsService.getRewardsDashboardData(customerAlpha.id, storeId);
  const cashbackAfterOrder = await CustomerRewardsService.getCashbackDashboardData(customerAlpha.id);

  console.log(`✓ Balances After Order #${orderWithRewards.orderNumber}:`);
  console.log(`  Points: 400 -> ${rewardsAfterOrder.pointsBalance} pts (-200 pts used)`);
  console.log(`  Cashback: ₹45 -> ₹${cashbackAfterOrder.availableBalance} (-₹20 used)`);

  if (rewardsAfterOrder.pointsBalance !== 200 || cashbackAfterOrder.availableBalance !== 25) {
    throw new Error("Balances were not debited after order placement");
  }

  // Cancel the order
  await PortalOrderService.cancelOrder(customerAlpha.id, orderWithRewards.id, "Testing refund rollback");

  const rewardsAfterCancel = await CustomerRewardsService.getRewardsDashboardData(customerAlpha.id, storeId);
  const cashbackAfterCancel = await CustomerRewardsService.getCashbackDashboardData(customerAlpha.id);

  console.log(`✓ Balances After Cancellation:`);
  console.log(`  Points: 200 -> ${rewardsAfterCancel.pointsBalance} pts (+200 pts restored)`);
  console.log(`  Cashback: ₹25 -> ₹${cashbackAfterCancel.availableBalance} (+₹20 restored)`);

  if (rewardsAfterCancel.pointsBalance !== 400 || cashbackAfterCancel.availableBalance !== 45) {
    throw new Error("Balances were not restored after order cancellation");
  }

  console.log("\n================================================================================");
  console.log("  >>> ALL PHASE 29 CUSTOMER REWARDS & CASHBACK TESTS PASSED 100% <<<");
  console.log("================================================================================\n");
}

runPhase29CustomerRewardsTests()
  .catch((err) => {
    console.error("\n❌ Phase 29 Test Failed:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

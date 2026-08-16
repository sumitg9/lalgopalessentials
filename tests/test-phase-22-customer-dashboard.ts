import { prisma } from "../src/lib/prisma";
import { CustomerDashboardService } from "../src/modules/portal/services/customer-dashboard.service";
import { CustomerAuthService } from "../src/modules/portal/services/customer-auth.service";
import { CartService } from "../src/modules/portal/services/cart.service";
import { CashbackService } from "../src/modules/rewards/services/cashback.service";
import { LoyaltyService } from "../src/modules/loyalty/services/loyalty.service";
import { PortalCheckoutService } from "../src/modules/portal/services/portal-checkout.service";

async function runPhase22CustomerDashboardTests() {
  console.log("\n================================================================================");
  console.log("  TESTING PHASE 22: CUSTOMER DASHBOARD & MULTI-TENANT ISOLATION ARCHITECTURE");
  console.log("================================================================================\n");

  const store = await prisma.store.findFirst();
  if (!store) throw new Error("No store found in database");
  const storeId = store.id;

  const timestamp = Date.now();

  // ============================================================================
  // SETUP: CREATE TWO DISTINCT CUSTOMERS (CUSTOMER A & CUSTOMER B)
  // ============================================================================
  console.log("--- [SETUP] Creating Test Customers A and B ---");
  const customerA = await CustomerAuthService.register({
    storeId,
    name: "Customer Alpha",
    email: `cust_a_${timestamp}@example.com`,
    phone: `98320${Math.floor(10000 + Math.random() * 40000)}`,
    password: "PasswordAlpha123!",
    confirmPassword: "PasswordAlpha123!",
  });

  const customerB = await CustomerAuthService.register({
    storeId,
    name: "Customer Beta",
    email: `cust_b_${timestamp}@example.com`,
    phone: `98320${Math.floor(50000 + Math.random() * 40000)}`,
    password: "PasswordBeta123!",
    confirmPassword: "PasswordBeta123!",
  });

  console.log(`✓ Created Customer A: ${customerA.name} (User: ${customerA.userId})`);
  console.log(`✓ Created Customer B: ${customerB.name} (User: ${customerB.userId})`);

  // Credit Cashback & Points for Customer A
  await CashbackService.earnCashback(storeId, customerA.id, null, 150.0, "Welcome Bonus");
  await prisma.rewardAccount.update({
    where: { customerId: customerA.id },
    data: { pointsBalance: 350, lifetimeEarned: 350 },
  });

  // Fetch Sample Products
  const products = await prisma.product.findMany({
    where: { storeId, deletedAt: null, isActive: true },
    take: 2,
  });

  // Create an Order for Customer A
  await CartService.addItem(storeId, customerA.id, products[0].id, null, 2);
  const orderA = await PortalCheckoutService.createPortalOrder({
    storeId,
    customerId: customerA.id,
    channel: "ONLINE_DELIVERY",
    paymentMethod: "UPI",
    notes: "Order by Customer A",
  });
  console.log(`✓ Created Order for Customer A: #${orderA.orderNumber} (ID: ${orderA.id})`);

  // Create an Order for Customer B
  await CartService.addItem(storeId, customerB.id, products[1].id, null, 1);
  const orderB = await PortalCheckoutService.createPortalOrder({
    storeId,
    customerId: customerB.id,
    channel: "ONLINE_DELIVERY",
    paymentMethod: "CASH",
    notes: "Order by Customer B",
  });
  console.log(`✓ Created Order for Customer B: #${orderB.orderNumber} (ID: ${orderB.id})`);

  // ============================================================================
  // TEST 1: DASHBOARD DATA AGGREGATION FOR CUSTOMER A
  // ============================================================================
  console.log("\n--- [TEST 1] Testing Dashboard Data Aggregation for Customer A ---");
  const dashboardA = await CustomerDashboardService.getDashboardData(customerA.userId, storeId);

  console.log(`✓ Customer Name: ${dashboardA.customer.name} (Code: ${dashboardA.customer.customerCode})`);
  console.log(`✓ Cashback Balance: ₹${dashboardA.wallet.cashbackBalance.toFixed(2)}`);
  console.log(`✓ Reward Points: ${dashboardA.loyalty.pointsBalance} pts (Monetary Value: ₹${dashboardA.loyalty.monetaryValue})`);
  console.log(`✓ Loyalty Tier: ${dashboardA.loyalty.tier}`);
  console.log(`✓ Recent Orders Count: ${dashboardA.recentOrders.length}`);
  console.log(`✓ Active Orders Tracking Count: ${dashboardA.activeOrders.length}`);

  if (dashboardA.wallet.cashbackBalance !== 150.0) {
    throw new Error("Customer A cashback balance mismatch");
  }
  if (dashboardA.loyalty.pointsBalance !== 350 || dashboardA.loyalty.monetaryValue !== 30) {
    throw new Error("Customer A reward points calculation mismatch");
  }
  if (dashboardA.recentOrders.length === 0 || dashboardA.recentOrders[0].id !== orderA.id) {
    throw new Error("Customer A recent orders missing");
  }

  // ============================================================================
  // TEST 2: STRICT CROSS-CUSTOMER ISOLATION
  // ============================================================================
  console.log("\n--- [TEST 2] Testing Cross-Customer Multi-Tenant Isolation ---");
  const dashboardB = await CustomerDashboardService.getDashboardData(customerB.userId, storeId);

  console.log(`✓ Customer B Order Count: ${dashboardB.recentOrders.length} (Order: #${dashboardB.recentOrders[0]?.orderNumber})`);
  console.log(`✓ Customer B Cashback Balance: ₹${dashboardB.wallet.cashbackBalance}`);

  // Customer A dashboard MUST NOT contain Customer B's order
  const orderBInDashboardA = dashboardA.recentOrders.some((o) => o.id === orderB.id);
  console.log(`✓ Customer B Order in Customer A Dashboard: ${orderBInDashboardA ? "LEAKED (FAIL)" : "ISOLATED (PASS)"}`);
  if (orderBInDashboardA) throw new Error("Security breach: Customer B order leaked to Customer A");

  // Customer B dashboard MUST NOT contain Customer A's order
  const orderAInDashboardB = dashboardB.recentOrders.some((o) => o.id === orderA.id);
  console.log(`✓ Customer A Order in Customer B Dashboard: ${orderAInDashboardB ? "LEAKED (FAIL)" : "ISOLATED (PASS)"}`);
  if (orderAInDashboardB) throw new Error("Security breach: Customer A order leaked to Customer B");

  // ============================================================================
  // TEST 3: 1-CLICK QUICK REORDER & OWNERSHIP VERIFICATION
  // ============================================================================
  console.log("\n--- [TEST 3] Testing 1-Click Quick Reorder & Ownership Verification ---");
  
  // Attempt 1: Customer A legitimately reorders Customer A's order
  const reorderResult = await CustomerDashboardService.quickReorder(customerA.userId, orderA.id, storeId);
  console.log(`✓ Customer A reordered: ${reorderResult.reorderedCount} items added to cart (Cart total items: ${reorderResult.newCartCount})`);
  if (reorderResult.reorderedCount === 0 || reorderResult.newCartCount === 0) {
    throw new Error("Quick reorder failed for legitimate owner");
  }

  // Attempt 2: Customer B attempts to reorder Customer A's order (MUST FAIL)
  let unauthorizedCaught = false;
  try {
    await CustomerDashboardService.quickReorder(customerB.userId, orderA.id, storeId);
  } catch (err: any) {
    unauthorizedCaught = true;
    console.log(`✓ Unauthorized reorder rejected: "${err.message}"`);
  }
  if (!unauthorizedCaught) throw new Error("Customer B was able to reorder Customer A's order");

  // ============================================================================
  // TEST 4: IN-FLIGHT ORDER TRACKING MILESTONES
  // ============================================================================
  console.log("\n--- [TEST 4] Testing In-Flight Order Tracking & Milestones ---");
  if (dashboardA.activeOrders.length === 0) {
    throw new Error("Active tracking orders missing");
  }
  const trackedOrder = dashboardA.activeOrders[0];
  console.log(`✓ Tracked Order: #${trackedOrder.orderNumber}`);
  console.log(`  Current Status: ${trackedOrder.status}`);
  console.log(`  Milestone Timeline Entries: ${trackedOrder.statusTimeline.length}`);
  trackedOrder.statusTimeline.forEach((st) => console.log(`    - [${st.status}] ${st.notes || ""}`));

  // ============================================================================
  // TEST 5: ACTIVE COUPONS & OFFERS ACCESSIBILITY
  // ============================================================================
  console.log("\n--- [TEST 5] Testing Active Offers in Dashboard ---");
  console.log(`✓ Total Available Public Coupons & Discounts: ${dashboardA.availableOffers.length}`);
  dashboardA.availableOffers.forEach((o) => {
    console.log(`  - [${o.isCoupon ? "COUPON" : "OFFER"}] ${o.code ? `Code: ${o.code} | ` : ""}${o.title} (${o.description})`);
  });

  console.log("\n================================================================================");
  console.log("  >>> ALL PHASE 22 CUSTOMER DASHBOARD TESTS PASSED 100% <<<");
  console.log("================================================================================\n");
}

runPhase22CustomerDashboardTests()
  .catch((err) => {
    console.error("\n❌ Phase 22 Test Failed:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

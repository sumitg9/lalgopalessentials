import { prisma } from "../src/lib/prisma";
import { CustomerAuthService } from "../src/modules/portal/services/customer-auth.service";
import { CartService } from "../src/modules/portal/services/cart.service";
import { AddressService } from "../src/modules/portal/services/address.service";
import { PortalCheckoutService } from "../src/modules/portal/services/portal-checkout.service";
import { PortalOrderService } from "../src/modules/portal/services/portal-order.service";

async function runPhase28CustomerOrdersTests() {
  console.log("\n================================================================================");
  console.log("  TESTING PHASE 28: CUSTOMER ORDERS, TRACKING TIMELINE & SECURITY");
  console.log("================================================================================\n");

  const store = await prisma.store.findFirst();
  if (!store) throw new Error("No store found in database");
  const storeId = store.id;

  const timestamp = Date.now();

  // 1. Create Customer A (Owner)
  const customerA = await CustomerAuthService.register({
    storeId,
    name: "Customer Alpha",
    email: `alpha_${timestamp}@example.com`,
    phone: `98320${Math.floor(10000 + Math.random() * 80000)}`,
    password: "PasswordAlpha123!",
    confirmPassword: "PasswordAlpha123!",
  });

  // 2. Create Customer B (Attacker / Other Customer)
  const customerB = await CustomerAuthService.register({
    storeId,
    name: "Customer Beta",
    email: `beta_${timestamp}@example.com`,
    phone: `98320${Math.floor(10000 + Math.random() * 80000)}`,
    password: "PasswordBeta123!",
    confirmPassword: "PasswordBeta123!",
  });

  const products = await prisma.product.findMany({
    where: { storeId, deletedAt: null, isActive: true },
    take: 2,
  });
  if (products.length < 2) throw new Error("Need at least 2 products for orders testing");

  // Create address for Customer A
  const addrA = await AddressService.createAddress(customerA.id, {
    name: customerA.name,
    phone: customerA.phone,
    street: "10 South Deshbandhu Para",
    city: "Siliguri",
    state: "West Bengal",
    postalCode: "734004",
    addressType: "HOME",
    isDefault: true,
  });

  // Seed reward points & cashback to Customer A
  await prisma.rewardAccount.upsert({
    where: { customerId: customerA.id },
    create: { customerId: customerA.id, pointsBalance: 200, lifetimeEarned: 200 },
    update: { pointsBalance: 200 },
  });

  // Place Order 1 for Customer A (ONLINE_DELIVERY, 2 units of product 0)
  await CartService.addItem(storeId, customerA.id, products[0].id, null, 2);
  const order1 = await PortalCheckoutService.createPortalOrder({
    storeId,
    customerId: customerA.id,
    channel: "ONLINE_DELIVERY",
    deliveryAddressId: addrA.id,
    pointsToRedeem: 100, // ₹10 discount
    paymentMethod: "CASH",
  });

  console.log(`✓ Created Order 1 for Alpha: #${order1.orderNumber} (Status: ${order1.status})`);

  // Place Order 2 for Customer A (ONLINE_PICKUP, 1 unit of product 1)
  await CartService.addItem(storeId, customerA.id, products[1].id, null, 1);
  const order2 = await PortalCheckoutService.createPortalOrder({
    storeId,
    customerId: customerA.id,
    channel: "ONLINE_PICKUP",
    paymentMethod: "UPI",
  });

  console.log(`✓ Created Order 2 for Alpha: #${order2.orderNumber} (Status: ${order2.status})`);

  // ============================================================================
  // TEST 1: ORDER HISTORY LISTING & STATUS FILTERING
  // ============================================================================
  console.log("\n--- [TEST 1] Testing Order History Listing & Status Filtering ---");
  const allOrdersA = await PortalOrderService.getCustomerOrders(customerA.id, "ALL");
  console.log(`✓ Customer Alpha Total Orders: ${allOrdersA.length}`);
  if (allOrdersA.length !== 2) throw new Error("Expected 2 orders for Customer Alpha");

  const confirmedOrdersA = await PortalOrderService.getCustomerOrders(customerA.id, "CONFIRMED");
  console.log(`✓ Filter CONFIRMED: ${confirmedOrdersA.length} orders found`);
  if (confirmedOrdersA.length !== 1 || confirmedOrdersA[0].id !== order1.id) {
    throw new Error("Filtering by CONFIRMED failed");
  }

  const pendingOrdersA = await PortalOrderService.getCustomerOrders(customerA.id, "PENDING");
  console.log(`✓ Filter PENDING: ${pendingOrdersA.length} orders found`);
  if (pendingOrdersA.length !== 1 || pendingOrdersA[0].id !== order2.id) {
    throw new Error("Filtering by PENDING failed");
  }

  // Verify Customer B has 0 orders
  const ordersB = await PortalOrderService.getCustomerOrders(customerB.id, "ALL");
  console.log(`✓ Customer Beta Total Orders: ${ordersB.length} (Isolated)`);
  if (ordersB.length !== 0) throw new Error("Customer Beta should have 0 orders");

  // ============================================================================
  // TEST 2: MULTI-TENANT SECURITY CHECK (CROSS-ACCOUNT ACCESS MUST FAIL)
  // ============================================================================
  console.log("\n--- [TEST 2] Testing Direct Cross-Account Access Security ---");
  let directAccessBlocked = false;
  try {
    // Customer B attempts to access Customer A's order1 details
    await PortalOrderService.getCustomerOrderById(customerB.id, order1.id);
  } catch (err: any) {
    directAccessBlocked = true;
    console.log(`✓ Unauthorized direct order access blocked: "${err.message}"`);
  }
  if (!directAccessBlocked) {
    throw new Error("SECURITY BREACH: Customer B was able to view Customer A's order!");
  }

  let reorderBlocked = false;
  try {
    // Customer B attempts to reorder Customer A's order1
    await PortalOrderService.reorderItems(customerB.id, storeId, order1.id);
  } catch (err: any) {
    reorderBlocked = true;
    console.log(`✓ Unauthorized reorder attempt blocked: "${err.message}"`);
  }
  if (!reorderBlocked) {
    throw new Error("SECURITY BREACH: Customer B was able to reorder Customer A's order!");
  }

  // ============================================================================
  // TEST 3: VISUAL ORDER TRACKING TIMELINE & DETAILS
  // ============================================================================
  console.log("\n--- [TEST 3] Testing Visual Order Tracking Timeline & Details ---");
  const orderDetails = await PortalOrderService.getCustomerOrderById(customerA.id, order1.id);
  console.log(`✓ Order Details Loaded: #${orderDetails.orderNumber}`);
  console.log(`  Channel: ${orderDetails.channel}`);
  console.log(`  Timeline Milestones: ${orderDetails.timeline.length} steps`);
  orderDetails.timeline.forEach((step, idx) => {
    console.log(`    [${idx + 1}] ${step.label} (${step.status}) -> Completed: ${step.isCompleted}, Current: ${step.isCurrent}`);
  });
  console.log(`  Items Count: ${orderDetails.items.length} items`);
  console.log(`  Delivery Address: ${orderDetails.deliveryAddress?.addressLine1}, ${orderDetails.deliveryAddress?.city}`);
  console.log(`  Reward Discount Applied: ₹${orderDetails.pricing.rewardDiscount}`);

  if (orderDetails.timeline.length < 4 || !orderDetails.timeline[1].isCompleted) {
    throw new Error("Timeline milestones incorrectly calculated");
  }

  // ============================================================================
  // TEST 4: REORDER WITH REAL-TIME STOCK & PRICE VALIDATION
  // ============================================================================
  console.log("\n--- [TEST 4] Testing Reorder with Stock Revalidation ---");
  // Customer Alpha reorders order1
  const reorderRes = await PortalOrderService.reorderItems(customerA.id, storeId, order1.id);
  console.log(`✓ Reorder Result: Added ${reorderRes.addedCount} items (Skipped: ${reorderRes.skippedCount})`);

  const cartAfterReorder = await CartService.getCart(storeId, customerA.id);
  console.log(`✓ Active Cart after Reorder: ${cartAfterReorder.totalQuantity} items | Subtotal: ₹${cartAfterReorder.subtotal}`);
  if (cartAfterReorder.totalQuantity === 0) {
    throw new Error("Cart was empty after reorder action");
  }

  // ============================================================================
  // TEST 5: ORDER CANCELLATION BUSINESS RULES & INVENTORY RESTORATION
  // ============================================================================
  console.log("\n--- [TEST 5] Testing Order Cancellation & Rollback ---");
  // Initial inventory before cancellation
  const invBefore = await prisma.inventory.findFirst({
    where: { storeId, productId: products[0].id, variantId: null },
  });
  const initialQty = Number(invBefore?.quantity || 0);

  // Cancel order1
  const cancelledOrder = await PortalOrderService.cancelOrder(
    customerA.id,
    order1.id,
    "Mistakenly ordered extra quantity"
  );
  console.log(`✓ Order Cancelled: #${cancelledOrder.orderNumber} (New Status: ${cancelledOrder.status})`);
  if (cancelledOrder.status !== "CANCELLED") {
    throw new Error("Order status was not updated to CANCELLED");
  }

  // Verify inventory restored
  const invAfter = await prisma.inventory.findFirst({
    where: { storeId, productId: products[0].id, variantId: null },
  });
  const restoredQty = Number(invAfter?.quantity || 0);
  console.log(`✓ Restored Inventory: ${initialQty} -> ${restoredQty} (+2 units restored)`);
  if (restoredQty !== initialQty + 2) {
    throw new Error("Inventory was not restored upon order cancellation");
  }

  // Verify Timeline reflects cancellation
  const cancelledDetails = await PortalOrderService.getCustomerOrderById(customerA.id, order1.id);
  console.log(`✓ Cancelled Order Timeline: ${cancelledDetails.timeline[0].label} (${cancelledDetails.timeline[0].status})`);
  if (cancelledDetails.timeline[0].status !== "CANCELLED") {
    throw new Error("Timeline did not update to CANCELLED state");
  }

  // Verify cannot cancel an already cancelled order
  let duplicateCancelBlocked = false;
  try {
    await PortalOrderService.cancelOrder(customerA.id, order1.id, "Trying again");
  } catch (err: any) {
    duplicateCancelBlocked = true;
    console.log(`✓ Duplicate cancellation correctly blocked: "${err.message}"`);
  }
  if (!duplicateCancelBlocked) {
    throw new Error("Duplicate cancellation was not blocked");
  }

  console.log("\n================================================================================");
  console.log("  >>> ALL PHASE 28 CUSTOMER ORDERS & TRACKING TESTS PASSED 100% <<<");
  console.log("================================================================================\n");
}

runPhase28CustomerOrdersTests()
  .catch((err) => {
    console.error("\n❌ Phase 28 Test Failed:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

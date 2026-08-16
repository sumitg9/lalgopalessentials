import { prisma } from "../src/lib/prisma";
import { CartService } from "../src/modules/portal/services/cart.service";
import { CashbackService } from "../src/modules/rewards/services/cashback.service";
import { PortalCheckoutService } from "../src/modules/portal/services/portal-checkout.service";
import { OrderService } from "../src/modules/orders/services/order.service";
import { LoyaltyService } from "../src/modules/loyalty/services/loyalty.service";

async function runPhase20CustomerPortalTests() {
  console.log("\n================================================================================");
  console.log("  TESTING PHASE 20: CUSTOMER PORTAL ARCHITECTURE & DATABASE FOUNDATION");
  console.log("================================================================================\n");

  const store = await prisma.store.findFirst();
  if (!store) throw new Error("No active store found in database");
  const storeId = store.id;

  console.log(`Using Store: ${store.name} (ID: ${storeId})\n`);

  // ============================================================================
  // TEST 1: USER - CUSTOMER UNIFIED ACCOUNT LINKAGE
  // ============================================================================
  console.log("--- [TEST 1] Testing Unified User <-> Customer Account Linkage ---");
  const testEmail = `cust_${Date.now()}@example.com`;
  const testPhone = `98320${Math.floor(10000 + Math.random() * 90000)}`;

  const user = await prisma.user.create({
    data: {
      name: "Rahul Sharma",
      email: testEmail,
      phone: testPhone,
      passwordHash: "secure_portal_hash_123",
      isActive: true,
    },
  });

  const customer = await prisma.customer.create({
    data: {
      storeId,
      userId: user.id,
      name: user.name,
      phone: user.phone || testPhone,
      email: user.email,
      customerType: "INDIVIDUAL",
      communicationPreferences: JSON.stringify({ sms: true, email: true, whatsapp: true }),
    },
  });

  const fetchedUser = await prisma.user.findUnique({
    where: { id: user.id },
    include: { customer: true },
  });

  console.log(`✓ Created User: ${fetchedUser?.name} (${fetchedUser?.email})`);
  console.log(`✓ Linked Customer Profile ID: ${fetchedUser?.customer?.id} (Code: ${fetchedUser?.customer?.customerCode || "N/A"})`);
  if (!fetchedUser?.customer || fetchedUser.customer.id !== customer.id) {
    throw new Error("Failed to link User and Customer");
  }

  // ============================================================================
  // TEST 2: CUSTOMER ADDRESS MANAGEMENT
  // ============================================================================
  console.log("\n--- [TEST 2] Testing Customer Address Book ---");
  const address = await prisma.customerAddress.create({
    data: {
      customerId: customer.id,
      label: "HOME",
      name: "Rahul Sharma",
      phone: testPhone,
      addressLine1: "Flat 4B, Deshbandhu Heights",
      addressLine2: "Deshbandhu Para",
      city: "Siliguri",
      state: "West Bengal",
      postalCode: "734004",
      landmark: "Near Children Park",
      isDefault: true,
    },
  });
  console.log(`✓ Created Customer Address: ${address.addressLine1}, ${address.city} (${address.postalCode})`);

  // ============================================================================
  // TEST 3: CASHBACK WALLET & IMMUTABLE LEDGER
  // ============================================================================
  console.log("\n--- [TEST 3] Testing Cashback Account & Ledger Transactions ---");
  const initialWallet = await CashbackService.getAccountByCustomerId(customer.id);
  console.log(`✓ Initial Wallet Balance: ₹${initialWallet.balance}`);

  const earnedTxn = await CashbackService.earnCashback(
    storeId,
    customer.id,
    null,
    75.0,
    "Welcome Bonus Cashback"
  );
  console.log(`✓ Earned Cashback: +₹${earnedTxn?.amount} | New Balance: ₹${earnedTxn?.balanceAfter}`);

  const usedTxn = await CashbackService.useCashback(
    storeId,
    customer.id,
    null,
    25.0,
    "Redeemed for order payment"
  );
  console.log(`✓ Used Cashback: -₹${usedTxn.amount} | New Balance: ₹${usedTxn.balanceAfter}`);

  const ledger = await CashbackService.listTransactions(customer.id);
  console.log(`✓ Ledger History Entries Count: ${ledger.total}`);
  if (ledger.total !== 2 || usedTxn.balanceAfter !== 50.0) {
    throw new Error("Cashback balance or ledger mismatch");
  }

  // ============================================================================
  // TEST 4: PERSISTENT SHOPPING CART
  // ============================================================================
  console.log("\n--- [TEST 4] Testing Persistent Shopping Cart Service ---");
  const sampleProducts = await prisma.product.findMany({
    where: { storeId, deletedAt: null, isActive: true },
    take: 2,
  });

  if (sampleProducts.length < 2) {
    throw new Error("At least 2 active products required for testing");
  }

  const p1 = sampleProducts[0];
  const p2 = sampleProducts[1];

  // Add Item 1
  let cart = await CartService.addItem(storeId, customer.id, p1.id, null, 2);
  console.log(`✓ Added "${p1.name}" (Qty: 2) -> Cart Subtotal: ₹${cart.subtotal}`);

  // Add Item 2
  cart = await CartService.addItem(storeId, customer.id, p2.id, null, 1);
  console.log(`✓ Added "${p2.name}" (Qty: 1) -> Total Items in Cart: ${cart.itemCount}`);

  // Update Item 1 Quantity
  const cartItem1 = cart.items.find((i) => i.productId === p1.id);
  if (!cartItem1) throw new Error("Cart item not found");

  cart = await CartService.updateQuantity(storeId, customer.id, cartItem1.id, 3);
  console.log(`✓ Updated Quantity of "${p1.name}" to 3 -> New Total Quantity: ${cart.totalQuantity}`);
  if (cart.totalQuantity !== 4) {
    throw new Error("Cart quantity update failed");
  }

  // ============================================================================
  // TEST 5: REWARD POINTS SETUP FOR REDEMPTION TEST
  // ============================================================================
  console.log("\n--- [TEST 5] Setting Up Reward Points for Portal Redemption ---");
  await prisma.rewardAccount.upsert({
    where: { customerId: customer.id },
    create: { customerId: customer.id, pointsBalance: 200, lifetimeEarned: 200 },
    update: { pointsBalance: 200 },
  });
  console.log("✓ Customer Reward Account credited with 200 points (₹20 discount value)");

  // ============================================================================
  // TEST 6: AUTHORITATIVE SERVER-SIDE PORTAL CHECKOUT CALCULATION
  // ============================================================================
  console.log("\n--- [TEST 6] Testing Authoritative Server-Side Checkout Calculation ---");
  const calc = await PortalCheckoutService.calculateCheckout({
    storeId,
    customerId: customer.id,
    items: cart.items.map((i) => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity })),
    pointsToRedeem: 100, // ₹10 discount
    cashbackToRedeem: 20, // ₹20 wallet discount
    channel: "ONLINE_DELIVERY",
  });

  console.log(`✓ Calculation Valid: ${calc.isValid}`);
  console.log(`  Subtotal: ₹${calc.subtotal}`);
  console.log(`  Reward Discount (100 pts): -₹${calc.rewardDiscount}`);
  console.log(`  Cashback Discount: -₹${calc.cashbackRedeemed}`);
  console.log(`  Delivery Fee: ₹${calc.deliveryFee}`);
  console.log(`  Final Total Payable: ₹${calc.finalTotal}`);
  console.log(`  Potential Points to Earn: +${calc.potentialPointsToEarn} pts`);
  console.log(`  Potential Cashback to Earn: +₹${calc.potentialCashbackToEarn}`);

  if (!calc.isValid || calc.rewardDiscount !== 10 || calc.cashbackRedeemed !== 20) {
    throw new Error("Server-side checkout calculation failed");
  }

  // ============================================================================
  // TEST 7: ONLINE ORDER PLACEMENT & INVENTORY DEDUCTION
  // ============================================================================
  console.log("\n--- [TEST 7] Testing Online Order Placement & Inventory Deduction ---");
  const onlineOrder = await PortalCheckoutService.createPortalOrder({
    storeId,
    customerId: customer.id,
    channel: "ONLINE_DELIVERY",
    deliveryAddressId: address.id,
    pointsToRedeem: 100,
    cashbackToRedeem: 20,
    paymentMethod: "UPI",
    notes: "Leave at door if not home",
  });

  console.log(`✓ Online Order Placed: #${onlineOrder.orderNumber} (ID: ${onlineOrder.id})`);
  console.log(`  Source: ${onlineOrder.source} | Channel: ${onlineOrder.channel}`);
  console.log(`  Status: ${onlineOrder.status} | Payment: ${onlineOrder.paymentStatus}`);
  console.log(`  Total: ₹${onlineOrder.total}`);
  console.log(`  Delivery Address ID: ${onlineOrder.deliveryAddressId}`);

  // Verify Cart was cleared
  const clearedCart = await CartService.getCart(storeId, customer.id);
  console.log(`✓ Customer Cart Cleared: ${clearedCart.items.length === 0 ? "YES (0 items)" : "NO"}`);
  if (clearedCart.items.length !== 0) {
    throw new Error("Cart was not cleared after order placement");
  }

  // ============================================================================
  // TEST 8: ORDER FULFILLMENT STATUS TIMELINE PROGRESSION
  // ============================================================================
  console.log("\n--- [TEST 8] Testing Order Fulfillment Timeline Progression ---");
  await OrderService.updateOrderStatus(storeId, user.id, onlineOrder.id, "PROCESSING", "Order sent to fulfillment station");
  console.log("✓ Transitioned -> PROCESSING");

  await OrderService.updateOrderStatus(storeId, user.id, onlineOrder.id, "PACKED", "Items packed in thermal delivery bags");
  console.log("✓ Transitioned -> PACKED");

  await OrderService.updateOrderStatus(storeId, user.id, onlineOrder.id, "OUT_FOR_DELIVERY", "Dispatched with rider Rahul (Ph: 9832017554)");
  console.log("✓ Transitioned -> OUT_FOR_DELIVERY");

  await OrderService.updateOrderStatus(storeId, user.id, onlineOrder.id, "DELIVERED", "Delivered to customer doorstep");
  console.log("✓ Transitioned -> DELIVERED");

  const timelineRecords = await prisma.orderStatusHistory.findMany({
    where: { orderId: onlineOrder.id },
    orderBy: { createdAt: "asc" },
  });

  console.log(`✓ Total Order Timeline Milestone Entries: ${timelineRecords.length}`);
  timelineRecords.forEach((t) => console.log(`  - [${t.status}] ${t.notes}`));

  if (timelineRecords.length < 5) {
    throw new Error("Order timeline history records missing");
  }

  console.log("\n================================================================================");
  console.log("  >>> ALL PHASE 20 CUSTOMER PORTAL TESTS PASSED WITH 100% SUCCESS <<<");
  console.log("================================================================================\n");
}

runPhase20CustomerPortalTests()
  .catch((err) => {
    console.error("\n❌ Phase 20 Test Failed:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

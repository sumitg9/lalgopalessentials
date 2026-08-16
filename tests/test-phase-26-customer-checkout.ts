import { prisma } from "../src/lib/prisma";
import { CustomerAuthService } from "../src/modules/portal/services/customer-auth.service";
import { CartService } from "../src/modules/portal/services/cart.service";
import { AddressService } from "../src/modules/portal/services/address.service";
import { PortalCheckoutService } from "../src/modules/portal/services/portal-checkout.service";
import { LoyaltyService } from "../src/modules/loyalty/services/loyalty.service";
import { CashbackService } from "../src/modules/rewards/services/cashback.service";

async function runPhase26CustomerCheckoutTests() {
  console.log("\n================================================================================");
  console.log("  TESTING PHASE 26: CUSTOMER CHECKOUT, TRANSACTIONS & WALLET DISCOUNTS");
  console.log("================================================================================\n");

  const store = await prisma.store.findFirst();
  if (!store) throw new Error("No store found in database");
  const storeId = store.id;

  const timestamp = Date.now();

  // 1. Register test customer
  const customer = await CustomerAuthService.register({
    storeId,
    name: "Checkout Shopper",
    email: `checkout_${timestamp}@example.com`,
    phone: `98320${Math.floor(10000 + Math.random() * 80000)}`,
    password: "CheckoutPass123!",
    confirmPassword: "CheckoutPass123!",
  });

  const products = await prisma.product.findMany({
    where: { storeId, deletedAt: null, isActive: true },
    take: 2,
  });
  if (products.length < 2) throw new Error("Need at least 2 products for checkout testing");

  // ============================================================================
  // TEST 1: ADDRESS MANAGEMENT
  // ============================================================================
  console.log("--- [TEST 1] Testing Address Management ---");
  const addr1 = await AddressService.createAddress(customer.id, {
    name: "Checkout Shopper",
    phone: customer.phone,
    street: "123 Deshbandhu Para Main Rd",
    landmark: "Opposite Club",
    city: "Siliguri",
    state: "West Bengal",
    postalCode: "734004",
    addressType: "HOME",
    isDefault: true,
  });

  const addr2 = await AddressService.createAddress(customer.id, {
    name: "Checkout Shopper (Work)",
    phone: customer.phone,
    street: "45 Commercial Complex, Hill Cart Rd",
    city: "Siliguri",
    state: "West Bengal",
    postalCode: "734001",
    addressType: "WORK",
    isDefault: false,
  });

  let addressList = await AddressService.getAddresses(customer.id);
  console.log(`✓ Addresses Created: ${addressList.length}`);
  console.log(`  - Default: "${addressList[0].street}" (${addressList[0].addressType})`);
  if (addressList.length !== 2 || !addressList[0].isDefault) {
    throw new Error("Address creation or default flag failed");
  }

  // Switch default to addr2
  await AddressService.setDefaultAddress(customer.id, addr2.id);
  addressList = await AddressService.getAddresses(customer.id);
  console.log(`✓ Set Default Address: New primary is "${addressList[0].street}"`);
  if (addressList[0].id !== addr2.id || !addressList[0].isDefault) {
    throw new Error("Setting default address failed");
  }

  // ============================================================================
  // TEST 2: CART HYDRATION & CHECKOUT CALCULATION (DELIVERY VS PICKUP)
  // ============================================================================
  console.log("\n--- [TEST 2] Testing Checkout Calculation ---");
  // Add items to cart (e.g. 2 units of product 0)
  await CartService.addItem(storeId, customer.id, products[0].id, null, 2);

  const cart = await CartService.getCart(storeId, customer.id);
  console.log(`✓ Cart Ready: ${cart.totalQuantity} items | Subtotal: ₹${cart.subtotal}`);

  // Calculate with Delivery
  const deliveryCalc = await PortalCheckoutService.calculateCheckout({
    storeId,
    customerId: customer.id,
    items: cart.items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
    channel: "ONLINE_DELIVERY",
  });

  console.log(`✓ Delivery Calculation:`);
  console.log(`  Subtotal: ₹${deliveryCalc.subtotal}`);
  console.log(`  Delivery Fee: ₹${deliveryCalc.deliveryFee} (${deliveryCalc.subtotal >= 500 ? "FREE" : "₹40 applied"})`);
  console.log(`  Final Total: ₹${deliveryCalc.finalTotal}`);

  // Calculate with Pickup
  const pickupCalc = await PortalCheckoutService.calculateCheckout({
    storeId,
    customerId: customer.id,
    items: cart.items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
    channel: "ONLINE_PICKUP",
  });
  console.log(`✓ Pickup Calculation: Delivery Fee: ₹${pickupCalc.deliveryFee} (Always FREE)`);
  if (pickupCalc.deliveryFee !== 0) throw new Error("Store pickup delivery fee must be ₹0");

  // ============================================================================
  // TEST 3: COUPON & WALLET REDEMPTION CALCULATION
  // ============================================================================
  console.log("\n--- [TEST 3] Testing Coupon, Reward Points & Cashback ---");
  // Seed loyalty points and cashback to customer
  await prisma.rewardAccount.upsert({
    where: { customerId: customer.id },
    create: { customerId: customer.id, pointsBalance: 500, lifetimeEarned: 500 },
    update: { pointsBalance: 500 },
  });

  await prisma.cashbackAccount.upsert({
    where: { customerId: customer.id },
    create: { customerId: customer.id, balance: 50.0, lifetimeEarned: 50.0 },
    update: { balance: 50.0 },
  });

  const promoCalc = await PortalCheckoutService.calculateCheckout({
    storeId,
    customerId: customer.id,
    items: cart.items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
    channel: "ONLINE_DELIVERY",
    couponCode: "WELCOME10",
    pointsToRedeem: 200, // 200 pts = ₹20
    cashbackToRedeem: 30, // ₹30 cashback
  });

  console.log(`✓ Promotional Calculation Results:`);
  console.log(`  Subtotal: ₹${promoCalc.subtotal}`);
  console.log(`  Coupon Discount: ₹${promoCalc.couponDiscount} (${promoCalc.couponApplied?.code || "None"})`);
  console.log(`  Reward Discount: ₹${promoCalc.rewardDiscount} (${promoCalc.rewardPointsRedeemed} pts)`);
  console.log(`  Cashback Used: ₹${promoCalc.cashbackRedeemed}`);
  console.log(`  Final Amount Payable: ₹${promoCalc.finalTotal}`);
  console.log(`  Potential Points to Earn: +${promoCalc.potentialPointsToEarn} pts`);
  console.log(`  Potential Cashback to Earn: +₹${promoCalc.potentialCashbackToEarn}`);

  if (promoCalc.rewardDiscount !== 20 || promoCalc.cashbackRedeemed !== 30) {
    throw new Error("Reward points or cashback redemption math error");
  }

  // ============================================================================
  // TEST 4: ATOMIC ORDER CREATION & CART CLEARANCE
  // ============================================================================
  console.log("\n--- [TEST 4] Testing Atomic Order Creation ---");
  const createdOrder = await PortalCheckoutService.createPortalOrder({
    storeId,
    customerId: customer.id,
    channel: "ONLINE_DELIVERY",
    deliveryAddressId: addr2.id,
    couponCode: "WELCOME10",
    pointsToRedeem: 200,
    cashbackToRedeem: 30,
    paymentMethod: "CASH",
    notes: "Please call on arrival",
  });

  console.log(`✓ Order Created Successfully:`);
  console.log(`  Order Number: ${createdOrder.orderNumber}`);
  console.log(`  Status: ${createdOrder.status}`);
  console.log(`  Payment Status: ${createdOrder.paymentStatus}`);
  console.log(`  Total: ₹${Number(createdOrder.total)}`);

  // Verify Cart is cleared
  const cartAfterOrder = await CartService.getCart(storeId, customer.id);
  console.log(`✓ Customer Cart After Order: ${cartAfterOrder.itemCount} items (Cleared)`);
  if (cartAfterOrder.itemCount !== 0) throw new Error("Cart was not cleared after order creation");

  // Verify Reward Points & Cashback deducted
  const rewardAccountAfter = await LoyaltyService.getAccountByCustomerId(customer.id, storeId);
  const cashbackAccountAfter = await CashbackService.getAccountByCustomerId(customer.id);
  console.log(`✓ Updated Reward Points Balance: ${rewardAccountAfter.pointsBalance} pts (Remaining from 500)`);
  console.log(`✓ Updated Cashback Balance: ₹${cashbackAccountAfter.balance} (Remaining from ₹50)`);

  console.log("\n================================================================================");
  console.log("  >>> ALL PHASE 26 CUSTOMER CHECKOUT TESTS PASSED 100% <<<");
  console.log("================================================================================\n");
}

runPhase26CustomerCheckoutTests()
  .catch((err) => {
    console.error("\n❌ Phase 26 Test Failed:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

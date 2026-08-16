import { prisma } from "../src/lib/prisma";
import { CartService } from "../src/modules/portal/services/cart.service";
import { CustomerAuthService } from "../src/modules/portal/services/customer-auth.service";

async function runPhase25CustomerCartTests() {
  console.log("\n================================================================================");
  console.log("  TESTING PHASE 25: CUSTOMER SHOPPING CART & INVENTORY VALIDATION");
  console.log("================================================================================\n");

  const store = await prisma.store.findFirst();
  if (!store) throw new Error("No store found in database");
  const storeId = store.id;

  const timestamp = Date.now();

  // Create two test customers
  const customerA = await CustomerAuthService.register({
    storeId,
    name: "Cart Customer Alpha",
    email: `cart_a_${timestamp}@example.com`,
    phone: `98320${Math.floor(10000 + Math.random() * 40000)}`,
    password: "PasswordAlpha123!",
    confirmPassword: "PasswordAlpha123!",
  });

  const customerB = await CustomerAuthService.register({
    storeId,
    name: "Cart Customer Beta",
    email: `cart_b_${timestamp}@example.com`,
    phone: `98320${Math.floor(50000 + Math.random() * 40000)}`,
    password: "PasswordBeta123!",
    confirmPassword: "PasswordBeta123!",
  });

  const products = await prisma.product.findMany({
    where: { storeId, deletedAt: null, isActive: true },
    take: 2,
  });
  if (products.length < 2) throw new Error("Need at least 2 products for cart tests");

  // ============================================================================
  // TEST 1: ADD ITEM & CART PERSISTENCE
  // ============================================================================
  console.log("--- [TEST 1] Testing Add Item & Cart Persistence ---");
  await CartService.addItem(storeId, customerA.id, products[0].id, null, 2);
  await CartService.addItem(storeId, customerA.id, products[1].id, null, 1);

  const cartA = await CartService.getCart(storeId, customerA.id);
  console.log(`✓ Cart Created for Customer A:`);
  console.log(`  Distinct Line Items: ${cartA.itemCount}`);
  console.log(`  Total Quantity: ${cartA.totalQuantity}`);
  console.log(`  Subtotal: ₹${cartA.subtotal}`);

  if (cartA.itemCount !== 2 || cartA.totalQuantity !== 3) {
    throw new Error("Cart line item or total quantity mismatch");
  }

  // ============================================================================
  // TEST 2: QUANTITY INCREMENT & DECREMENT
  // ============================================================================
  console.log("\n--- [TEST 2] Testing Quantity Updates ---");
  const firstItemId = cartA.items[0].id;
  
  // Increase from 2 to 4
  const updatedCart = await CartService.updateQuantity(storeId, customerA.id, firstItemId, 4);
  console.log(`✓ Updated Quantity to 4: Total items in cart = ${updatedCart.totalQuantity}`);
  if (updatedCart.totalQuantity !== 5) {
    throw new Error("Quantity increment calculation mismatch");
  }

  // Decrease to 1
  const decreasedCart = await CartService.updateQuantity(storeId, customerA.id, firstItemId, 1);
  console.log(`✓ Decreased Quantity to 1: Total items in cart = ${decreasedCart.totalQuantity}`);
  if (decreasedCart.totalQuantity !== 2) {
    throw new Error("Quantity decrement calculation mismatch");
  }

  // ============================================================================
  // TEST 3: MULTI-TENANT ISOLATION & UNAUTHORIZED ITEM TAMPERING
  // ============================================================================
  console.log("\n--- [TEST 3] Testing Cross-Customer Isolation ---");
  
  // Customer B attempts to modify Customer A's cart item (MUST FAIL)
  let unauthorizedCaught = false;
  try {
    await CartService.updateQuantity(storeId, customerB.id, firstItemId, 10);
  } catch (err: any) {
    unauthorizedCaught = true;
    console.log(`✓ Unauthorized item modification blocked: "${err.message}"`);
  }
  if (!unauthorizedCaught) throw new Error("Customer B was able to modify Customer A's cart item");

  // Verify Customer B's cart is completely empty
  const cartB = await CartService.getCart(storeId, customerB.id);
  console.log(`✓ Customer B Cart items: ${cartB.itemCount} (Isolated from Customer A)`);
  if (cartB.itemCount !== 0) throw new Error("Customer B cart contains leaked items");

  // ============================================================================
  // TEST 4: INVENTORY VALIDATION
  // ============================================================================
  console.log("\n--- [TEST 4] Testing Real-Time Inventory Validation ---");
  let inventoryBlockCaught = false;
  try {
    // Attempt to add an absurd quantity (e.g. 99,999 units)
    await CartService.addItem(storeId, customerA.id, products[0].id, null, 99999);
  } catch (err: any) {
    inventoryBlockCaught = true;
    console.log(`✓ Excessive quantity rejected by inventory check: "${err.message}"`);
  }
  if (!inventoryBlockCaught) throw new Error("Excessive quantity was not rejected by inventory validation");

  // ============================================================================
  // TEST 5: REMOVE SINGLE ITEM & CLEAR CART
  // ============================================================================
  console.log("\n--- [TEST 5] Testing Line Item Removal & Full Clear ---");
  const cartAfterRemoval = await CartService.removeItem(storeId, customerA.id, firstItemId);
  console.log(`✓ Removed Item 1: Remaining line items = ${cartAfterRemoval.itemCount}`);
  if (cartAfterRemoval.itemCount !== 1) {
    throw new Error("Item removal failed");
  }

  // Clear Cart
  await CartService.clearCart(storeId, customerA.id);
  const clearedCart = await CartService.getCart(storeId, customerA.id);
  console.log(`✓ Cleared Entire Cart: Remaining items = ${clearedCart.itemCount} (Subtotal: ₹${clearedCart.subtotal})`);
  if (clearedCart.itemCount !== 0 || clearedCart.subtotal !== 0) {
    throw new Error("Clear cart failed");
  }

  console.log("\n================================================================================");
  console.log("  >>> ALL PHASE 25 CUSTOMER SHOPPING CART TESTS PASSED 100% <<<");
  console.log("================================================================================\n");
}

runPhase25CustomerCartTests()
  .catch((err) => {
    console.error("\n❌ Phase 25 Test Failed:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

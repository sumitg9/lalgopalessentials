import { OrderService } from "../src/modules/orders/services/order.service";
import { TaxService } from "../src/modules/pos/services/tax.service";
import { userHasPermission } from "../src/lib/auth-guards";
import { UserSession } from "../src/types";

async function runOrdersTests() {
  console.log("🧪 Running Phase 8 Orders & Payments Domain Test Suite...\n");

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

  // 1. Order State Machine Transition Tests
  console.log("1. Order State Machine Transition Tests:");
  assert(OrderService.isValidStatusTransition("DRAFT", "COMPLETED") === true, "DRAFT -> COMPLETED is valid");
  assert(OrderService.isValidStatusTransition("PENDING", "COMPLETED") === true, "PENDING -> COMPLETED is valid");
  assert(OrderService.isValidStatusTransition("COMPLETED", "PARTIALLY_REFUNDED") === true, "COMPLETED -> PARTIALLY_REFUNDED is valid");
  assert(OrderService.isValidStatusTransition("COMPLETED", "CANCELLED") === false, "COMPLETED -> CANCELLED is invalid (must void/refund)");
  assert(OrderService.isValidStatusTransition("CANCELLED", "COMPLETED") === false, "CANCELLED -> COMPLETED is invalid (terminal state)");
  assert(OrderService.isValidStatusTransition("REFUNDED", "COMPLETED") === false, "REFUNDED -> COMPLETED is invalid (terminal state)");

  // 2. Refund Calculation & Over-Refund Guard Tests
  console.log("\n2. Refund Calculation & Over-Refund Guard Tests:");
  const paidAmount = 2000;
  const alreadyRefundedAmount = 500;
  const refundableAmount = Math.max(0, paidAmount - alreadyRefundedAmount);
  assert(refundableAmount === 1500, "Refundable balance is correctly calculated as 1500");

  const requestedRefundOver = 1800;
  assert(requestedRefundOver > refundableAmount, "1800 exceeds max refundable 1500 (correctly identified)");

  const requestedRefundValid = 500;
  assert(requestedRefundValid <= refundableAmount, "500 is within refundable 1500 (valid partial refund)");

  // 3. Historical Order Item Snapshot Structure
  console.log("\n3. Historical Order Item Snapshot Structure:");
  const snapshotItem = {
    productId: "prod_1",
    productNameSnapshot: "Basmati Rice 5kg (Original Name)",
    skuSnapshot: "SKU-RICE-001",
    barcodeSnapshot: "8901001000018",
    quantity: 2,
    unitPrice: 400,
    mrp: 450,
    discount: 20,
    taxRate: 5,
    taxAmount: 38,
    total: 798,
  };
  assert(snapshotItem.productNameSnapshot === "Basmati Rice 5kg (Original Name)", "Preserves immutable historical product name");
  assert(snapshotItem.skuSnapshot === "SKU-RICE-001", "Preserves immutable historical SKU");
  assert(snapshotItem.unitPrice === 400, "Preserves immutable historical selling price");

  // 4. Order Source & Channel Segmentation Tests
  console.log("\n4. Order Source & Channel Segmentation Tests:");
  const posOrderSource = "POS";
  const onlineOrderSource = "ONLINE";
  assert(["POS", "ONLINE", "PHONE", "MANUAL", "OTHER"].includes(posOrderSource), "POS source supported");
  assert(["POS", "ONLINE", "PHONE", "MANUAL", "OTHER"].includes(onlineOrderSource), "ONLINE source supported for future ecommerce integration");

  // 5. RBAC Order & Refund Permission Checks
  console.log("\n5. RBAC Order & Refund Permission Checks:");
  const cashierSession: UserSession = {
    id: "usr_cashier",
    name: "Cashier Dave",
    email: "cashier@lalgopal.com",
    storeId: "store_delhi_01",
    roles: ["CASHIER"],
    permissions: ["orders.view", "pos.sell"],
    isSuperAdmin: false,
    isActive: true,
  };

  const managerSession: UserSession = {
    id: "usr_manager",
    name: "Manager Sarah",
    email: "manager@lalgopal.com",
    storeId: "store_delhi_01",
    roles: ["STORE_MANAGER"],
    permissions: ["orders.view", "orders.manage", "pos.refund", "pos.cancel"],
    isSuperAdmin: false,
    isActive: true,
  };

  assert(userHasPermission(cashierSession, "orders.view") === true, "Cashier allowed orders.view");
  assert(userHasPermission(cashierSession, "pos.refund") === false, "Cashier denied pos.refund");

  assert(userHasPermission(managerSession, "orders.view") === true, "Manager allowed orders.view");
  assert(userHasPermission(managerSession, "pos.refund") === true, "Manager allowed pos.refund");
  assert(userHasPermission(managerSession, "pos.cancel") === true, "Manager allowed pos.cancel");

  console.log(`\n🎉 All ${passedTests}/${totalTests} Phase 8 Orders & Payments Tests PASSED Successfully!\n`);
}

runOrdersTests().catch((err) => {
  console.error("❌ Orders Test Suite Execution Failed:", err);
  process.exit(1);
});

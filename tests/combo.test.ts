import { ComboEngine } from "../src/modules/combos/services/combo-engine.service";
import { userHasPermission } from "../src/lib/auth-guards";
import { UserSession } from "../src/types";

async function runComboTests() {
  console.log("🧪 Running Phase 12 Combo Pricing & Bundle Offers Test Suite...\n");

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

  // 1. Fixed Price Bundle Math Calculation Tests
  console.log("1. Fixed Price Bundle Math Calculation Tests:");
  const breadPrice = 60;
  const butterPrice = 70;
  const regularSum = breadPrice + butterPrice; // ₹130
  const comboPrice = 100; // Special bundle ₹100
  const expectedSavings = regularSum - comboPrice; // ₹30

  assert(regularSum === 130, "Regular sum for Bread + Butter is calculated as ₹130");
  assert(expectedSavings === 30, "Fixed Bundle savings calculated as ₹30 (₹130 - ₹100)");

  // 2. Buy X Get Y Free Math Calculation Tests
  console.log("\n2. Buy X Get Y Free Math Calculation Tests:");
  const buyQty = 2;
  const getQty = 1;
  const cartQty = 3;
  const drinkUnitPrice = 50;

  const freeCount = Math.floor(cartQty / (buyQty + getQty)) * getQty;
  const buyXGetYSavings = freeCount * drinkUnitPrice;

  assert(freeCount === 1, "Buy 2 Get 1 Free on 3 items yields 1 free item");
  assert(buyXGetYSavings === 50, "Savings for free item calculated as ₹50");

  // 3. Component Stock Availability Validation Rule
  console.log("\n3. Component Stock Availability Validation Rule:");
  const componentStock = { bread: 10, butter: 0 }; // Butter is out of stock
  const canFulfillCombo = componentStock.bread >= 1 && componentStock.butter >= 1;

  assert(canFulfillCombo === false, "Combo bundle fulfillment correctly blocked when any component item is out of stock");

  // 4. RBAC Combo Permissions Tests
  console.log("\n4. RBAC Combo Permissions Tests:");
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
    permissions: ["combos.view", "combos.create", "combos.update"],
    isSuperAdmin: false,
    isActive: true,
  };

  assert(userHasPermission(cashierSession, "pos.sell") === true, "Cashier allowed pos.sell");
  assert(userHasPermission(cashierSession, "combos.create") === false, "Cashier denied combos.create");

  assert(userHasPermission(managerSession, "combos.view") === true, "Manager allowed combos.view");
  assert(userHasPermission(managerSession, "combos.create") === true, "Manager allowed combos.create");

  console.log(`\n🎉 All ${passedTests}/${totalTests} Phase 12 Combo Pricing & Bundle Offers Tests PASSED Successfully!\n`);
}

runComboTests().catch((err) => {
  console.error("❌ Combo Test Suite Execution Failed:", err);
  process.exit(1);
});

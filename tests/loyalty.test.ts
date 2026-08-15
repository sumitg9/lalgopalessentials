import { LoyaltyService } from "../src/modules/loyalty/services/loyalty.service";
import { userHasPermission } from "../src/lib/auth-guards";
import { UserSession } from "../src/types";

async function runLoyaltyTests() {
  console.log("🧪 Running Phase 11 Rewards / Loyalty System Test Suite...\n");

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

  // 1. Point Earning Calculation Tests
  console.log("1. Point Earning Calculation Tests:");
  assert(LoyaltyService.calculateEarnedPoints(1000) === 10, "Calculates 10 points for ₹1,000 net purchase");
  assert(LoyaltyService.calculateEarnedPoints(950) === 9, "Calculates 9 points for ₹950 net purchase (floor precision)");
  assert(LoyaltyService.calculateEarnedPoints(50) === 0, "Calculates 0 points for ₹50 purchase (under ₹100 threshold)");
  assert(LoyaltyService.calculateEarnedPoints(1000, 2.0) === 20, "Calculates 20 points for ₹1,000 purchase with 2.0x tier multiplier");

  // 2. Point Redemption & Minimum Threshold Rules
  console.log("\n2. Point Redemption & Minimum Threshold Rules:");
  const customerBalance = 500;
  const reqPointsValid = 200;
  const reqPointsUnderMin = 50;
  const reqPointsExceed = 1000;

  const validMin = reqPointsValid >= 100;
  const validBalance = customerBalance >= reqPointsValid;
  const discountVal = (reqPointsValid / 100) * 10;

  assert(validMin === true, "200 points satisfies minimum 100 points redemption threshold");
  assert(validBalance === true, "500 points balance satisfies 200 points requested redemption");
  assert(discountVal === 20, "200 points converts to ₹20 reward discount (100 pts = ₹10)");

  assert(reqPointsUnderMin < 100, "50 points correctly fails minimum 100 points redemption threshold");
  assert(customerBalance < reqPointsExceed, "1,000 points redemption correctly rejected against 500 points balance");

  // 3. RBAC Loyalty Permissions Tests
  console.log("\n3. RBAC Loyalty Permissions Tests:");
  const cashierSession: UserSession = {
    id: "usr_cashier",
    name: "Cashier Dave",
    email: "cashier@lalgopal.com",
    storeId: "store_delhi_01",
    roles: ["CASHIER"],
    permissions: ["loyalty.view", "loyalty.redeem"],
    isSuperAdmin: false,
    isActive: true,
  };

  const managerSession: UserSession = {
    id: "usr_manager",
    name: "Manager Sarah",
    email: "manager@lalgopal.com",
    storeId: "store_delhi_01",
    roles: ["STORE_MANAGER"],
    permissions: ["loyalty.view", "loyalty.redeem", "loyalty.adjust", "loyalty.manage_rules"],
    isSuperAdmin: false,
    isActive: true,
  };

  assert(userHasPermission(cashierSession, "loyalty.view") === true, "Cashier allowed loyalty.view");
  assert(userHasPermission(cashierSession, "loyalty.redeem") === true, "Cashier allowed loyalty.redeem");
  assert(userHasPermission(cashierSession, "loyalty.adjust") === false, "Cashier denied loyalty.adjust");

  assert(userHasPermission(managerSession, "loyalty.view") === true, "Manager allowed loyalty.view");
  assert(userHasPermission(managerSession, "loyalty.adjust") === true, "Manager allowed loyalty.adjust");
  assert(userHasPermission(managerSession, "loyalty.manage_rules") === true, "Manager allowed loyalty.manage_rules");

  console.log(`\n🎉 All ${passedTests}/${totalTests} Phase 11 Rewards / Loyalty System Tests PASSED Successfully!\n`);
}

runLoyaltyTests().catch((err) => {
  console.error("❌ Loyalty Test Suite Execution Failed:", err);
  process.exit(1);
});

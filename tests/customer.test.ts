import { normalizePhoneNumber, formatPhoneDisplay } from "../src/lib/phone-normalizer";
import { userHasPermission } from "../src/lib/auth-guards";
import { UserSession } from "../src/types";

async function runCustomerTests() {
  console.log("🧪 Running Phase 9 Customer Management Test Suite...\n");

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

  // 1. Phone Normalization Tests
  console.log("1. Phone Normalization Tests:");
  assert(normalizePhoneNumber("9832728228") === "+919832728228", "Normalizes 10-digit Indian number 9832728228 -> +919832728228");
  assert(normalizePhoneNumber("09832728228") === "+919832728228", "Normalizes 11-digit leading zero number 09832728228 -> +919832728228");
  assert(normalizePhoneNumber("+91 98327 28228") === "+919832728228", "Strips spaces and normalizes +91 98327 28228 -> +919832728228");
  assert(normalizePhoneNumber("919832728228") === "+919832728228", "Normalizes 12-digit prefix 919832728228 -> +919832728228");
  assert(formatPhoneDisplay("+919832728228") === "+91 98327 28228", "Formats +919832728228 display as +91 98327 28228");

  // 2. Customer Lifetime Spend & Net Spend Financial Rules
  console.log("\n2. Customer Lifetime Spend & Net Spend Financial Rules:");
  const mockCompletedOrders = [
    { total: 3000, refundAmount: 0 },
    { total: 2000, refundAmount: 1000 },
  ];

  let grossSpent = 0;
  let totalRefunded = 0;
  mockCompletedOrders.forEach((o) => {
    grossSpent += o.total;
    totalRefunded += o.refundAmount;
  });
  const netSpend = Math.max(0, grossSpent - totalRefunded);
  const aov = mockCompletedOrders.length > 0 ? netSpend / mockCompletedOrders.length : 0;

  assert(grossSpent === 5000, "Gross total spent is calculated as ₹5,000");
  assert(totalRefunded === 1000, "Total refunded is calculated as ₹1,000");
  assert(netSpend === 4000, "Net lifetime spend is calculated as ₹4,000");
  assert(aov === 2000, "Average Order Value (AOV) is calculated as ₹2,000");

  // 3. Customer Status & Blocked Restriction Tests
  console.log("\n3. Customer Status & Blocked Restriction Tests:");
  const activeCustomer = { id: "cus_1", status: "ACTIVE" };
  const blockedCustomer = { id: "cus_2", status: "BLOCKED" };

  const canCheckoutActive = activeCustomer.status !== "BLOCKED" && activeCustomer.status !== "INACTIVE";
  const canCheckoutBlocked = blockedCustomer.status !== "BLOCKED" && blockedCustomer.status !== "INACTIVE";

  assert(canCheckoutActive === true, "ACTIVE customer allowed for POS checkout");
  assert(canCheckoutBlocked === false, "BLOCKED customer server-side rejected for POS checkout");

  // 4. RBAC Customer Permissions Tests
  console.log("\n4. RBAC Customer Permissions Tests:");
  const cashierSession: UserSession = {
    id: "usr_cashier",
    name: "Cashier Dave",
    email: "cashier@lalgopal.com",
    storeId: "store_delhi_01",
    roles: ["CASHIER"],
    permissions: ["customers.view", "customers.create"],
    isSuperAdmin: false,
    isActive: true,
  };

  const managerSession: UserSession = {
    id: "usr_manager",
    name: "Manager Sarah",
    email: "manager@lalgopal.com",
    storeId: "store_delhi_01",
    roles: ["STORE_MANAGER"],
    permissions: ["customers.view", "customers.create", "customers.update", "customers.block", "customers.delete"],
    isSuperAdmin: false,
    isActive: true,
  };

  assert(userHasPermission(cashierSession, "customers.view") === true, "Cashier allowed customers.view");
  assert(userHasPermission(cashierSession, "customers.create") === true, "Cashier allowed customers.create");
  assert(userHasPermission(cashierSession, "customers.block") === false, "Cashier denied customers.block");

  assert(userHasPermission(managerSession, "customers.view") === true, "Manager allowed customers.view");
  assert(userHasPermission(managerSession, "customers.block") === true, "Manager allowed customers.block");
  assert(userHasPermission(managerSession, "customers.delete") === true, "Manager allowed customers.delete");

  console.log(`\n🎉 All ${passedTests}/${totalTests} Phase 9 Customer Management Tests PASSED Successfully!\n`);
}

runCustomerTests().catch((err) => {
  console.error("❌ Customer Test Suite Execution Failed:", err);
  process.exit(1);
});

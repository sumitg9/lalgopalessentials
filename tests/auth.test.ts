import { hashPassword, verifyPassword } from "../src/lib/password";
import {
  userHasPermission,
  userHasAnyPermission,
  userHasAllPermissions,
  userHasRole,
  isSuperAdminUser,
  canAccessStore,
} from "../src/lib/auth-guards";
import { checkRateLimit, clearRateLimit } from "../src/lib/rate-limit";
import { UserSession } from "../src/types";

async function runAuthTests() {
  console.log("🧪 Running Phase 2 Authentication & RBAC Test Suite...\n");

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

  // 1. Test Password Hashing & Verification
  console.log("1. Password Security & Hashing Tests:");
  const plainPassword = "SuperSecretPassword123!";
  const hash = await hashPassword(plainPassword);

  assert(typeof hash === "string" && hash.length > 20, "Password hash is a valid string");
  assert(!hash.includes(plainPassword), "Plain text password is never exposed inside hash");

  const isValid = await verifyPassword(plainPassword, hash);
  assert(isValid === true, "Valid password verifies correctly against hash");

  const isInvalid = await verifyPassword("WrongPassword!", hash);
  assert(isInvalid === false, "Invalid password fails verification");

  // 2. Test RBAC Permission & Role Guards
  console.log("\n2. RBAC Permission & Role Guard Tests:");
  const mockCashierUser: UserSession = {
    id: "usr_cashier_01",
    name: "Cashier John",
    email: "cashier@lalgopal.com",
    storeId: "store_delhi_01",
    roles: ["CASHIER"],
    permissions: ["dashboard.view", "pos.access", "orders.create"],
    isSuperAdmin: false,
    isActive: true,
  };

  const mockAdminUser: UserSession = {
    id: "usr_admin_01",
    name: "Super Admin",
    email: "admin@lalgopal.com",
    storeId: "store_delhi_01",
    roles: ["SUPER_ADMIN"],
    permissions: [],
    isSuperAdmin: true,
    isActive: true,
  };

  const mockInactiveUser: UserSession = {
    id: "usr_inactive_01",
    name: "Inactive User",
    email: "inactive@lalgopal.com",
    storeId: "store_delhi_01",
    roles: ["STORE_MANAGER"],
    permissions: ["products.create", "inventory.adjust"],
    isSuperAdmin: false,
    isActive: false,
  };

  // Cashier checks
  assert(userHasPermission(mockCashierUser, "pos.access") === true, "Cashier allowed pos.access");
  assert(userHasPermission(mockCashierUser, "products.delete") === false, "Cashier denied products.delete");
  assert(userHasRole(mockCashierUser, "CASHIER") === true, "Cashier role check passes");
  assert(userHasRole(mockCashierUser, "STORE_ADMIN") === false, "Cashier store admin role check fails");

  // Super Admin bypass checks
  assert(isSuperAdminUser(mockAdminUser) === true, "Super Admin detected correctly");
  assert(userHasPermission(mockAdminUser, "any.unlisted.permission") === true, "Super Admin passes any permission check");
  assert(userHasRole(mockAdminUser, "INVENTORY_MANAGER") === true, "Super Admin passes any role check");

  // Inactive user block checks
  assert(userHasPermission(mockInactiveUser, "products.create") === false, "Inactive user denied permission despite having array entry");

  // 3. Test Multi-Store Access Control
  console.log("\n3. Store-Aware Access Control Tests:");
  assert(canAccessStore(mockCashierUser, "store_delhi_01") === true, "User allowed access to assigned store");
  assert(canAccessStore(mockCashierUser, "store_mumbai_02") === false, "User denied access to unauthorized store");
  assert(canAccessStore(mockAdminUser, "store_mumbai_02") === true, "Super Admin allowed access to any store");

  // 4. Test Login Rate Limiting
  console.log("\n4. Login Rate Limiter Tests:");
  const testIp = "192.168.1.100";
  clearRateLimit(testIp);

  for (let i = 0; i < 5; i++) {
    const res = checkRateLimit(testIp, 5, 60000);
    assert(res.allowed === true, `Attempt ${i + 1} allowed under threshold`);
  }

  const blockedRes = checkRateLimit(testIp, 5, 60000);
  assert(blockedRes.allowed === false, "6th attempt blocked by rate limiter");
  assert(blockedRes.retryAfterSeconds > 0, "Rate limiter returns retryAfterSeconds value");
  clearRateLimit(testIp);

  console.log(`\n🎉 All ${passedTests}/${totalTests} Phase 2 Tests PASSED Successfully!\n`);
}

runAuthTests().catch((err) => {
  console.error("❌ Test Suite Execution Failed:", err);
  process.exit(1);
});

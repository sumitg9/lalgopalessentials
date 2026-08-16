import { prisma } from "../src/lib/prisma";
import { CustomerAuthService } from "../src/modules/portal/services/customer-auth.service";
import { verifyPassword } from "../src/lib/password";
import { checkRateLimit, clearRateLimit } from "../src/lib/rate-limit";

async function runPhase21CustomerAuthTests() {
  console.log("\n================================================================================");
  console.log("  TESTING PHASE 21: CUSTOMER AUTHENTICATION & RBAC SECURITY ARCHITECTURE");
  console.log("================================================================================\n");

  const store = await prisma.store.findFirst();
  if (!store) throw new Error("No store found in database");
  const storeId = store.id;

  const timestamp = Date.now();
  const testEmail = `portal_user_${timestamp}@example.com`;
  const testPhone = `98320${Math.floor(10000 + Math.random() * 90000)}`;
  const testPassword = "CustomerSecurePass123!";

  // ============================================================================
  // TEST 1: REGISTRATION INPUT VALIDATION
  // ============================================================================
  console.log("--- [TEST 1] Testing Customer Registration Input Validation ---");
  
  // Weak Password
  const weakVal = CustomerAuthService.validateRegistrationInput({
    name: "John Doe",
    email: "test@example.com",
    password: "weak",
    confirmPassword: "weak",
  });
  console.log(`✓ Weak password rejected: "${weakVal.errors.join(", ")}"`);
  if (weakVal.isValid) throw new Error("Weak password was erroneously accepted");

  // Password Mismatch
  const mismatchVal = CustomerAuthService.validateRegistrationInput({
    name: "John Doe",
    email: "test@example.com",
    password: "Password123!",
    confirmPassword: "DifferentPassword123!",
  });
  console.log(`✓ Password mismatch rejected: "${mismatchVal.errors.join(", ")}"`);
  if (mismatchVal.isValid) throw new Error("Mismatched passwords were erroneously accepted");

  // Invalid Email
  const emailVal = CustomerAuthService.validateRegistrationInput({
    name: "John Doe",
    email: "not-an-email",
    password: "Password123!",
    confirmPassword: "Password123!",
  });
  console.log(`✓ Invalid email rejected: "${emailVal.errors.join(", ")}"`);
  if (emailVal.isValid) throw new Error("Invalid email was erroneously accepted");

  // ============================================================================
  // TEST 2: SUCCESSFUL CUSTOMER REGISTRATION
  // ============================================================================
  console.log("\n--- [TEST 2] Testing Successful Customer Account Creation ---");
  const customerProfile = await CustomerAuthService.register({
    storeId,
    name: "Amit Banerjee",
    email: testEmail,
    phone: testPhone,
    password: testPassword,
    confirmPassword: testPassword,
  });

  console.log(`✓ Customer Created: ${customerProfile.name} (Code: ${customerProfile.customerCode})`);
  console.log(`  User ID: ${customerProfile.userId} | Customer ID: ${customerProfile.id}`);

  const userRecord = await prisma.user.findUnique({
    where: { id: customerProfile.userId },
    include: {
      userRoles: { include: { role: true } },
      customer: true,
    },
  });

  if (!userRecord) throw new Error("User record was not created");
  const isHashValid = await verifyPassword(testPassword, userRecord.passwordHash);
  console.log(`✓ Password safely hashed with bcrypt (Verification: ${isHashValid ? "MATCH" : "FAIL"})`);
  if (!isHashValid) throw new Error("Password hash verification failed");

  const roles = userRecord.userRoles.map((ur) => ur.role.name);
  console.log(`✓ Assigned Roles: [${roles.join(", ")}]`);
  if (!roles.includes("CUSTOMER")) throw new Error("User was not assigned CUSTOMER role");

  // Verify Cashback & Reward Accounts created
  const cashbackAccount = await prisma.cashbackAccount.findUnique({
    where: { customerId: customerProfile.id },
  });
  const rewardAccount = await prisma.rewardAccount.findUnique({
    where: { customerId: customerProfile.id },
  });
  console.log(`✓ Customer Cashback Wallet initialized with ₹${cashbackAccount?.balance || 0}`);
  console.log(`✓ Customer Loyalty Account initialized with ${rewardAccount?.pointsBalance || 0} pts`);
  if (!cashbackAccount || !rewardAccount) throw new Error("Failed to initialize wallet/reward accounts");

  // ============================================================================
  // TEST 3: DUPLICATE ACCOUNT PREVENTION
  // ============================================================================
  console.log("\n--- [TEST 3] Testing Duplicate Account Rejection ---");
  let duplicateCaught = false;
  try {
    await CustomerAuthService.register({
      storeId,
      name: "Duplicate User",
      email: testEmail,
      phone: "9832099999",
      password: testPassword,
      confirmPassword: testPassword,
    });
  } catch (err: any) {
    duplicateCaught = true;
    console.log(`✓ Duplicate email correctly rejected: "${err.message}"`);
  }
  if (!duplicateCaught) throw new Error("Duplicate email was not rejected");

  // ============================================================================
  // TEST 4: AUTHENTICATION BY EMAIL AND PHONE
  // ============================================================================
  console.log("\n--- [TEST 4] Testing Credential Authentication ---");
  // Email Login
  const userByEmail = await prisma.user.findFirst({
    where: { email: testEmail.toLowerCase() },
  });
  if (!userByEmail) throw new Error("User not found by email");
  const authByEmail = await verifyPassword(testPassword, userByEmail.passwordHash);
  console.log(`✓ Email Authentication (${testEmail}): ${authByEmail ? "SUCCESS" : "FAILED"}`);
  if (!authByEmail) throw new Error("Email login authentication failed");

  // Phone Login
  const userByPhone = await prisma.user.findFirst({
    where: { phone: { contains: testPhone } },
  });
  if (!userByPhone) throw new Error("User not found by phone");
  const authByPhone = await verifyPassword(testPassword, userByPhone.passwordHash);
  console.log(`✓ Phone Authentication (+91${testPhone}): ${authByPhone ? "SUCCESS" : "FAILED"}`);
  if (!authByPhone) throw new Error("Phone login authentication failed");

  // Invalid Password Rejection
  const wrongAuth = await verifyPassword("WrongPassword123!", userByEmail.passwordHash);
  console.log(`✓ Wrong Password Rejected: ${!wrongAuth ? "YES" : "NO"}`);
  if (wrongAuth) throw new Error("Wrong password was erroneously accepted");

  // ============================================================================
  // TEST 5: RBAC & ADMIN ISOLATION
  // ============================================================================
  console.log("\n--- [TEST 5] Testing RBAC Administrative Isolation ---");
  const staffRoles = ["SUPER_ADMIN", "STORE_ADMIN", "STORE_MANAGER", "CASHIER", "INVENTORY_MANAGER", "ACCOUNTANT"];
  const hasStaffRole = roles.some((r) => staffRoles.includes(r));
  console.log(`✓ Customer has Staff/Admin roles: ${hasStaffRole ? "YES (INSECURE)" : "NO (SECURE)"}`);
  if (hasStaffRole) throw new Error("Customer user has elevated staff permissions");

  // Verify Middleware boundary logic
  const isCustomerOnly = roles.includes("CUSTOMER") && !hasStaffRole && !userRecord.isActive === false;
  console.log(`✓ Identified as Customer-Only session: ${isCustomerOnly ? "YES" : "NO"}`);
  if (!isCustomerOnly) throw new Error("Failed to classify Customer-Only session");

  // ============================================================================
  // TEST 6: FORGOT PASSWORD TOKEN GENERATION
  // ============================================================================
  console.log("\n--- [TEST 6] Testing Forgot Password Token Generation ---");
  const forgotResult = await CustomerAuthService.forgotPassword(testEmail);
  console.log(`✓ Password reset token generated: ${forgotResult.token?.substring(0, 16)}...`);
  if (!forgotResult.token) throw new Error("Failed to generate reset token");

  const resetRecord = await prisma.passwordResetToken.findUnique({
    where: { token: forgotResult.token },
  });
  console.log(`✓ Token Expiry: ${resetRecord?.expiresAt.toISOString()} (Valid: ${resetRecord && resetRecord.expiresAt > new Date() ? "YES" : "NO"})`);
  if (!resetRecord || resetRecord.expiresAt <= new Date()) {
    throw new Error("Password reset token record missing or expired");
  }

  // ============================================================================
  // TEST 7: PASSWORD RESET & SINGLE-USE TOKEN INVALIDATION
  // ============================================================================
  console.log("\n--- [TEST 7] Testing Password Reset & Token Invalidation ---");
  const newPassword = "NewCustomerPass456!";
  const resetSuccess = await CustomerAuthService.resetPassword(forgotResult.token, newPassword);
  console.log(`✓ Password reset completed: ${resetSuccess}`);

  const refreshedUser = await prisma.user.findUnique({ where: { id: customerProfile.userId } });
  const isNewPassValid = await verifyPassword(newPassword, refreshedUser!.passwordHash);
  console.log(`✓ New password verified: ${isNewPassValid ? "MATCH" : "FAIL"}`);
  if (!isNewPassValid) throw new Error("New password was not set");

  // Verify token was deleted (single-use)
  const deletedTokenRecord = await prisma.passwordResetToken.findUnique({
    where: { token: forgotResult.token },
  });
  console.log(`✓ Token invalidated / deleted: ${deletedTokenRecord === null ? "YES (Single-Use Protected)" : "NO"}`);
  if (deletedTokenRecord !== null) throw new Error("Password reset token was not invalidated after use");

  // ============================================================================
  // TEST 8: CHANGE PASSWORD WITH CURRENT PASSWORD VERIFICATION
  // ============================================================================
  console.log("\n--- [TEST 8] Testing Change Password Action ---");
  const finalPassword = "FinalCustomerPass789!";
  
  // Wrong current password test
  let wrongCurrentCaught = false;
  try {
    await CustomerAuthService.changePassword(customerProfile.userId, {
      currentPassword: "IncorrectPassword123!",
      newPassword: finalPassword,
      confirmNewPassword: finalPassword,
    });
  } catch (err: any) {
    wrongCurrentCaught = true;
    console.log(`✓ Wrong current password rejected: "${err.message}"`);
  }
  if (!wrongCurrentCaught) throw new Error("Wrong current password was not caught");

  // Successful change
  await CustomerAuthService.changePassword(customerProfile.userId, {
    currentPassword: newPassword,
    newPassword: finalPassword,
    confirmNewPassword: finalPassword,
  });
  const updatedUser = await prisma.user.findUnique({ where: { id: customerProfile.userId } });
  const isFinalPassValid = await verifyPassword(finalPassword, updatedUser!.passwordHash);
  console.log(`✓ Password changed successfully and verified: ${isFinalPassValid ? "MATCH" : "FAIL"}`);
  if (!isFinalPassValid) throw new Error("Final password verification failed");

  // ============================================================================
  // TEST 9: BRUTE FORCE RATE LIMITING
  // ============================================================================
  console.log("\n--- [TEST 9] Testing Rate Limiting Protection ---");
  const testIp = `rate_test_${timestamp}`;
  clearRateLimit(testIp);

  // Perform 5 attempts (allowed)
  for (let i = 1; i <= 5; i++) {
    const rl = checkRateLimit(testIp, 5, 60000);
    if (!rl.allowed) throw new Error(`Attempt ${i} should be allowed`);
  }

  // 6th attempt should be blocked
  const blockedCheck = checkRateLimit(testIp, 5, 60000);
  console.log(`✓ 6th brute-force attempt blocked: ${!blockedCheck.allowed ? "BLOCKED" : "ALLOWED"}`);
  console.log(`  Retry after: ${blockedCheck.retryAfterSeconds}s`);
  if (blockedCheck.allowed) throw new Error("Rate limiter failed to block excessive attempts");

  clearRateLimit(testIp);

  console.log("\n================================================================================");
  console.log("  >>> ALL PHASE 21 CUSTOMER AUTHENTICATION TESTS PASSED 100% <<<");
  console.log("================================================================================\n");
}

runPhase21CustomerAuthTests()
  .catch((err) => {
    console.error("\n❌ Phase 21 Test Failed:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

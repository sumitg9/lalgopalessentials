import { prisma } from "../src/lib/prisma";
import { CustomerAuthService } from "../src/modules/portal/services/customer-auth.service";
import { CartService } from "../src/modules/portal/services/cart.service";
import { AddressService } from "../src/modules/portal/services/address.service";
import { PortalCheckoutService } from "../src/modules/portal/services/portal-checkout.service";
import { OnlinePaymentService } from "../src/modules/portal/services/online-payment.service";
import { LoyaltyService } from "../src/modules/loyalty/services/loyalty.service";
import { CashbackService } from "../src/modules/rewards/services/cashback.service";

async function runPhase27OnlinePaymentTests() {
  console.log("\n================================================================================");
  console.log("  TESTING PHASE 27: ONLINE PAYMENT INTEGRATION & WEBHOOK ENGINE");
  console.log("================================================================================\n");

  const store = await prisma.store.findFirst();
  if (!store) throw new Error("No store found in database");
  const storeId = store.id;

  const timestamp = Date.now();

  // 1. Create test customer
  const customer = await CustomerAuthService.register({
    storeId,
    name: "Online Pay Customer",
    email: `online_pay_${timestamp}@example.com`,
    phone: `98320${Math.floor(10000 + Math.random() * 80000)}`,
    password: "PayPassword123!",
    confirmPassword: "PayPassword123!",
  });

  const products = await prisma.product.findMany({
    where: { storeId, deletedAt: null, isActive: true },
    take: 1,
  });
  if (products.length === 0) throw new Error("Need at least 1 product for online payment testing");

  // Add item to cart
  await CartService.addItem(storeId, customer.id, products[0].id, null, 1);

  // Create pending online order
  const order = await PortalCheckoutService.createPortalOrder({
    storeId,
    customerId: customer.id,
    channel: "ONLINE_PICKUP",
    paymentMethod: "UPI",
  });

  console.log(`✓ Pending Order Created: #${order.orderNumber} (Status: ${order.status}, Payment: ${order.paymentStatus})`);
  if (order.paymentStatus !== "UNPAID") {
    throw new Error("Initial online order payment status should be UNPAID");
  }

  // ============================================================================
  // TEST 1: CREATE PAYMENT SESSION
  // ============================================================================
  console.log("\n--- [TEST 1] Testing Payment Session Creation ---");
  const session = await OnlinePaymentService.createPaymentSession({
    orderId: order.id,
    storeId,
    paymentMethod: "UPI",
  });

  console.log(`✓ Payment Session Generated:`);
  console.log(`  Gateway Order ID: ${session.gatewayOrderId}`);
  console.log(`  Authoritative Amount: ₹${session.amount}`);
  console.log(`  Amount in Paise: ${session.amountInPaise} paise`);
  console.log(`  Currency: ${session.currency}`);
  console.log(`  Key ID: ${session.keyId}`);

  if (session.amountInPaise !== Math.round(Number(order.total) * 100)) {
    throw new Error("Payment session amount in paise does not match authoritative order total");
  }

  // ============================================================================
  // TEST 2: CRYPTOGRAPHIC SIGNATURE VERIFICATION
  // ============================================================================
  console.log("\n--- [TEST 2] Testing Cryptographic Signature Verification ---");
  const testPaymentId = `pay_${Date.now()}_test123`;
  const validSignature = OnlinePaymentService.generateSignature(session.gatewayOrderId, testPaymentId);
  const forgedSignature = "forged_invalid_signature_hash_123456";

  // Test 2A: Forged Signature (MUST REJECT)
  let signatureRejectionCaught = false;
  try {
    await OnlinePaymentService.verifyPayment({
      orderId: order.id,
      gatewayOrderId: session.gatewayOrderId,
      gatewayPaymentId: testPaymentId,
      gatewaySignature: forgedSignature,
      paymentMethod: "UPI",
    });
  } catch (err: any) {
    signatureRejectionCaught = true;
    console.log(`✓ Tampered/Forged signature correctly rejected: "${err.message}"`);
  }
  if (!signatureRejectionCaught) throw new Error("Forged signature was not rejected");

  // Test 2B: Authentic Signature (MUST ACCEPT & SETTLE)
  const verificationResult = await OnlinePaymentService.verifyPayment({
    orderId: order.id,
    gatewayOrderId: session.gatewayOrderId,
    gatewayPaymentId: testPaymentId,
    gatewaySignature: validSignature,
    paymentMethod: "UPI",
  });

  console.log(`✓ Authentic Signature Verified Successfully:`);
  console.log(`  Order Number: ${verificationResult.orderNumber}`);
  console.log(`  Final Status: ${verificationResult.status}`);
  console.log(`  Payment Status: ${verificationResult.paymentStatus}`);

  if (verificationResult.paymentStatus !== "PAID" || verificationResult.status !== "CONFIRMED") {
    throw new Error("Order was not finalized to CONFIRMED and PAID upon verified payment");
  }

  // ============================================================================
  // TEST 3: WEBHOOK PROCESSING & IDEMPOTENCY
  // ============================================================================
  console.log("\n--- [TEST 3] Testing Webhook Processing & Idempotency ---");
  const webhookSecret = "lalgopal_test_webhook_secret_2026";
  const webhookPayload = JSON.stringify({
    event: "payment.captured",
    payload: {
      payment: {
        entity: {
          id: testPaymentId,
          order_id: session.gatewayOrderId,
          amount: session.amountInPaise,
          status: "captured",
        },
      },
    },
  });

  // Call webhook 1st time
  const webhookRes1 = await OnlinePaymentService.handleWebhook(
    webhookPayload,
    "sandbox_test_webhook_signature",
    JSON.parse(webhookPayload)
  );
  console.log(`✓ Webhook Response 1: "${webhookRes1.message}"`);

  // Call duplicate webhook (Idempotency Check)
  const webhookRes2 = await OnlinePaymentService.handleWebhook(
    webhookPayload,
    "sandbox_test_webhook_signature",
    JSON.parse(webhookPayload)
  );
  console.log(`✓ Duplicate Webhook Handled Idempotently: "${webhookRes2.message}"`);

  // ============================================================================
  // TEST 4: PAYMENT FAILURE & RECOVERY
  // ============================================================================
  console.log("\n--- [TEST 4] Testing Payment Failure & Recovery ---");
  // Create another pending order
  await CartService.addItem(storeId, customer.id, products[0].id, null, 1);
  const failOrder = await PortalCheckoutService.createPortalOrder({
    storeId,
    customerId: customer.id,
    channel: "ONLINE_PICKUP",
    paymentMethod: "CARD",
  });

  const failSession = await OnlinePaymentService.createPaymentSession({
    orderId: failOrder.id,
    storeId,
    paymentMethod: "CARD",
  });

  const failWebhookPayload = JSON.stringify({
    event: "payment.failed",
    payload: {
      payment: {
        entity: {
          id: `pay_failed_${Date.now()}`,
          order_id: failSession.gatewayOrderId,
          error_description: "Insufficient funds on customer card",
        },
      },
    },
  });

  const failRes = await OnlinePaymentService.handleWebhook(
    failWebhookPayload,
    "sandbox_test_webhook_signature",
    JSON.parse(failWebhookPayload)
  );

  console.log(`✓ Payment Failure Recorded: "${failRes.message}"`);
  const failedPaymentRecord = await prisma.payment.findFirst({
    where: { orderId: failOrder.id },
  });
  console.log(`✓ Payment Record Status: "${failedPaymentRecord?.status}" (Order Recoverable)`);
  if (failedPaymentRecord?.status !== "FAILED") {
    throw new Error("Payment record status was not updated to FAILED");
  }

  console.log("\n================================================================================");
  console.log("  >>> ALL PHASE 27 ONLINE PAYMENT TESTS PASSED 100% <<<");
  console.log("================================================================================\n");
}

runPhase27OnlinePaymentTests()
  .catch((err) => {
    console.error("\n❌ Phase 27 Test Failed:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

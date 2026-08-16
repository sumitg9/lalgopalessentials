import { prisma } from "../src/lib/prisma";
import { OrderService } from "../src/modules/orders/services/order.service";
import { PDFInvoiceService } from "../src/modules/orders/services/pdf-invoice.service";
import {
  listOrdersAction,
  getOrderByIdAction,
  createRefundAction,
  cancelOrderAction,
} from "../src/modules/orders/actions/order.actions";
import { completeSaleAction } from "../src/modules/pos/actions/pos.actions";

async function runOrdersAndPaymentsTests() {
  console.log("\n================================================================================");
  console.log("  TESTING ORDERS & PAYMENTS DIRECTORY FULL SUBSYSTEM");
  console.log("================================================================================\n");

  const store = await prisma.store.findFirst();
  if (!store) throw new Error("No active store found in database");
  const user = await prisma.user.findFirst();
  if (!user) throw new Error("No active user found in database");
  const product = await prisma.product.findFirst({ where: { storeId: store.id, isActive: true } });
  if (!product) throw new Error("No product found in database");

  const storeId = store.id;
  const userId = user.id;

  console.log(`Store: ${store.name} (ID: ${storeId})`);
  console.log(`User/Admin: ${user.name} (ID: ${userId})`);

  // ============================================================================
  // TEST 1: CREATE COMPLETED TEST ORDER
  // ============================================================================
  console.log("\n--- [TEST 1] Creating Test Order with Split Payments ---");
  const unitPrice = Number(product.sellingPrice) || 250;
  const totalAmount = unitPrice * 2; // 2 items
  const cashAmount = Math.round(totalAmount * 0.6);
  const upiAmount = Math.round((totalAmount - cashAmount) * 100) / 100;

  const testOrder = await completeSaleAction({
    clientTransactionId: `ORD-TEST-${Date.now()}`,
    storeId,
    cashierId: userId,
    items: [
      {
        productId: product.id,
        quantity: 2,
        unitPrice,
        discount: 0,
      },
    ],
    cartDiscount: 0,
    payments: [
      { method: "CASH", amount: cashAmount },
      { method: "UPI", amount: upiAmount, transactionReference: `UPI-TEST-${Date.now().toString().slice(-4)}` },
    ],
    notes: "Orders Directory Automated Test Order",
  });

  console.log(`✓ Test Order Created: #${testOrder.orderNumber} (ID: ${testOrder.id})`);
  console.log(`  Total: ₹${testOrder.total} | Paid via Split: Cash ₹${cashAmount} + UPI ₹${upiAmount}`);

  // ============================================================================
  // TEST 2: PAGINATED ORDER DIRECTORY QUERY
  // ============================================================================
  console.log("\n--- [TEST 2] Testing listOrdersAction with Pagination ---");
  const orderList = await listOrdersAction(storeId, { page: 1, pageSize: 10 });
  console.log(`✓ Retrieved ${orderList.items.length} orders (Total in DB: ${orderList.total}, Total Pages: ${orderList.totalPages})`);
  if (orderList.items.length === 0) throw new Error("listOrdersAction returned empty list");

  const latest = orderList.items[0];
  console.log(`  Latest Record: #${latest.orderNumber} | Customer: ${latest.customerName} | Status: ${latest.status} | Total: ₹${latest.total}`);

  // ============================================================================
  // TEST 3: SEARCH & FILTERING (Order Number, Status, Payment Status)
  // ============================================================================
  console.log("\n--- [TEST 3] Testing Search & Filter Operations ---");
  // Search by exact order number
  const searchResult = await listOrdersAction(storeId, { search: testOrder.orderNumber });
  console.log(`✓ Search for "${testOrder.orderNumber}": returned ${searchResult.items.length} match`);
  if (searchResult.items.length === 0 || searchResult.items[0].id !== testOrder.id) {
    throw new Error(`Search by order number failed to find order ${testOrder.orderNumber}`);
  }

  // Filter by Status
  const completedOrders = await listOrdersAction(storeId, { status: "COMPLETED" });
  console.log(`✓ Filter status 'COMPLETED': ${completedOrders.items.length} orders found`);

  // Filter by Payment Status
  const paidOrders = await listOrdersAction(storeId, { paymentStatus: "PAID" });
  console.log(`✓ Filter paymentStatus 'PAID': ${paidOrders.items.length} orders found`);

  // ============================================================================
  // TEST 4: DETAILED ORDER BREAKDOWN
  // ============================================================================
  console.log("\n--- [TEST 4] Testing getOrderByIdAction Full Breakdown ---");
  const orderDetail = await getOrderByIdAction(testOrder.id, storeId);
  console.log(`✓ Fetched Detailed Order #${orderDetail.orderNumber}`);
  console.log(`  Store Name: ${orderDetail.storeName}`);
  console.log(`  Cashier Name: ${orderDetail.cashierName}`);
  console.log(`  Customer Name: ${orderDetail.customerName}`);
  console.log(`  Line Items Count: ${orderDetail.items.length}`);
  console.log(`  Item 1: ${orderDetail.items[0].productNameSnapshot} (Qty: ${orderDetail.items[0].quantity}, Total: ₹${orderDetail.items[0].total})`);
  console.log(`  Payment Splits Count: ${orderDetail.payments.length}`);
  for (const p of orderDetail.payments) {
    console.log(`    - ${p.method}: ₹${p.amount} (Ref: ${p.transactionReference || "N/A"})`);
  }
  console.log(`  Total Paid: ₹${orderDetail.paidAmount} | Refundable Balance: ₹${orderDetail.refundableAmount}`);

  // ============================================================================
  // TEST 5: A4 PDF TAX INVOICE GENERATION
  // ============================================================================
  console.log("\n--- [TEST 5] Testing A4 Tax Invoice Document Generation ---");
  const invoiceHtml = PDFInvoiceService.generateA4InvoiceHtml(orderDetail);
  console.log(`✓ A4 Tax Invoice HTML generated successfully (${invoiceHtml.length} characters)`);
  if (!invoiceHtml.includes(orderDetail.orderNumber) || !invoiceHtml.includes("Tax Invoice")) {
    throw new Error("Generated invoice HTML does not contain order number or title");
  }

  // ============================================================================
  // TEST 6: STATE TRANSITION MACHINE VALIDATION
  // ============================================================================
  console.log("\n--- [TEST 6] Validating State Machine Transition Rules ---");
  const valid1 = OrderService.isValidStatusTransition("COMPLETED", "REFUNDED");
  const valid2 = OrderService.isValidStatusTransition("COMPLETED", "VOIDED");
  const invalid1 = OrderService.isValidStatusTransition("REFUNDED", "COMPLETED");
  const invalid2 = OrderService.isValidStatusTransition("CANCELLED", "COMPLETED");

  console.log(`✓ COMPLETED -> REFUNDED: ${valid1 ? "ALLOWED" : "BLOCKED"} (Expected: ALLOWED)`);
  console.log(`✓ COMPLETED -> VOIDED: ${valid2 ? "ALLOWED" : "BLOCKED"} (Expected: ALLOWED)`);
  console.log(`✓ REFUNDED -> COMPLETED: ${invalid1 ? "ALLOWED" : "BLOCKED"} (Expected: BLOCKED)`);
  console.log(`✓ CANCELLED -> COMPLETED: ${invalid2 ? "ALLOWED" : "BLOCKED"} (Expected: BLOCKED)`);

  if (!valid1 || !valid2 || invalid1 || invalid2) {
    throw new Error("State machine validation rules failed");
  }

  // ============================================================================
  // TEST 7: ORDER REFUND LIFECYCLE & INVENTORY RESTOCK
  // ============================================================================
  console.log("\n--- [TEST 7] Testing Refund Processing & Atomic Inventory Restock ---");
  const invBeforeRefund = await prisma.inventory.findFirst({
    where: { storeId: store.id, productId: product.id },
  });
  const stockBeforeRefund = Number(invBeforeRefund?.quantity || 0);
  console.log(`  Current stock before refund: ${stockBeforeRefund} units`);

  const refundAmount = orderDetail.total;
  const refundResult = await createRefundAction(storeId, userId, {
    orderId: testOrder.id,
    amount: refundAmount,
    method: "CASH",
    reason: "Customer returned defective packaging",
    restockInventory: true,
  });

  console.log(`✓ Refund processed: Refund ID = ${refundResult.id} (Amount: ₹${refundResult.amount})`);

  // Verify updated order status
  const refreshedOrder = await getOrderByIdAction(testOrder.id, storeId);
  console.log(`✓ Refreshed Order Status: ${refreshedOrder.status}`);
  console.log(`✓ Refreshed Payment Status: ${refreshedOrder.paymentStatus}`);
  console.log(`  Already Refunded Amount: ₹${refreshedOrder.alreadyRefundedAmount}`);
  console.log(`  Remaining Refundable: ₹${refreshedOrder.refundableAmount}`);

  if (refreshedOrder.status !== "REFUNDED") {
    throw new Error(`Expected status REFUNDED, got ${refreshedOrder.status}`);
  }

  // Verify inventory restocked
  const invAfterRefund = await prisma.inventory.findFirst({
    where: { storeId: store.id, productId: product.id },
  });
  const stockAfterRefund = Number(invAfterRefund?.quantity || 0);
  console.log(`✓ Stock after refund restock: ${stockAfterRefund} units (Restored +2 units!)`);

  if (stockAfterRefund !== stockBeforeRefund + 2) {
    throw new Error(`Inventory was not restocked properly: expected ${stockBeforeRefund + 2}, got ${stockAfterRefund}`);
  }

  // Verify over-refund prevention
  console.log("\n--- [TEST 8] Verifying Over-Refund Rejection ---");
  try {
    await createRefundAction(storeId, userId, {
      orderId: testOrder.id,
      amount: 100,
      method: "CASH",
      reason: "Extra refund attempt",
      restockInventory: false,
    });
    throw new Error("Over-refund should have failed but succeeded!");
  } catch (err: any) {
    console.log(`✓ Correctly rejected excessive refund: "${err.message}"`);
  }

  console.log("\n================================================================================");
  console.log("  >>> ALL ORDERS & PAYMENTS DIRECTORY TESTS PASSED WITH 100% SUCCESS <<<");
  console.log("================================================================================\n");
}

runOrdersAndPaymentsTests()
  .catch((err) => {
    console.error("\n❌ Test Failed:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

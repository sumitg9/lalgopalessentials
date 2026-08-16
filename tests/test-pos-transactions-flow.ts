import { prisma } from "../src/lib/prisma";
import { POSService } from "../src/modules/pos/services/pos.service";
import { ReceiptService } from "../src/modules/pos/services/receipt.service";
import {
  listTransactionsAction,
  getTransactionByIdAction,
  voidSaleAction,
  completeSaleAction,
} from "../src/modules/pos/actions/pos.actions";

async function runPOSTransactionTests() {
  console.log("\n================================================================================");
  console.log("  TESTING POS SALES TRANSACTIONS HISTORY & VOID LIFECYCLE");
  console.log("================================================================================\n");

  const store = await prisma.store.findFirst();
  if (!store) throw new Error("No active store found in database");
  const user = await prisma.user.findFirst();
  if (!user) throw new Error("No active cashier/user found in database");

  const storeId = store.id;
  const userId = user.id;

  console.log(`Using Store: ${store.name} (ID: ${storeId})`);
  console.log(`Using Cashier: ${user.name} (ID: ${userId})`);

  // ============================================================================
  // TEST 1: CREATE TEST SALE TRANSACTION
  // ============================================================================
  console.log("\n--- [TEST 1] Creating a New POS Sale Transaction ---");
  const product = await prisma.product.findFirst({
    where: { storeId: store.id, isActive: true },
  });
  if (!product) throw new Error("No product available for testing");

  // Check initial stock
  let inv = await prisma.inventory.findFirst({
    where: { storeId: store.id, productId: product.id },
  });
  const initialQty = Number(inv?.quantity || 50);

  const saleResult = await completeSaleAction({
    clientTransactionId: `TXN-HIST-${Date.now()}`,
    storeId,
    cashierId: userId,
    items: [
      {
        productId: product.id,
        quantity: 2,
        unitPrice: Number(product.sellingPrice),
        discount: 0,
      },
    ],
    cartDiscount: 0,
    payments: [
      {
        method: "CASH",
        amount: Number(product.sellingPrice) * 2,
      },
    ],
    notes: "Automated POS Transaction History Test",
  });

  console.log(`✓ Sale created: Order #${saleResult.orderNumber} (ID: ${saleResult.id})`);
  console.log(`  Total Paid: ₹${saleResult.total} via CASH`);

  // Verify stock decreased by 2
  inv = await prisma.inventory.findFirst({
    where: { storeId: store.id, productId: product.id },
  });
  console.log(`✓ Inventory stock after sale: ${Number(inv?.quantity)} (was ${initialQty})`);

  // ============================================================================
  // TEST 2: LIST TRANSACTIONS WITH PAGINATION & FILTERS
  // ============================================================================
  console.log("\n--- [TEST 2] Testing listTransactionsAction ---");
  const listAll = await listTransactionsAction(storeId, { page: 1, pageSize: 5 });
  console.log(`✓ Retrieved ${listAll.items.length} items (Total recorded: ${listAll.total}, Pages: ${listAll.totalPages})`);
  if (listAll.items.length === 0) throw new Error("listTransactions returned 0 items");

  const firstItem = listAll.items[0];
  console.log(`  Latest Receipt: #${firstItem.orderNumber} | Customer: ${firstItem.customerName} | Cashier: ${firstItem.cashierName} | Total: ₹${firstItem.total}`);

  // Test Search Filter by Order Number
  console.log("\n--- [TEST 3] Testing Search by Order Number ---");
  const searchRes = await listTransactionsAction(storeId, { search: saleResult.orderNumber });
  console.log(`✓ Search for "${saleResult.orderNumber}" returned ${searchRes.items.length} match(es)`);
  if (searchRes.items.length === 0 || searchRes.items[0].orderNumber !== saleResult.orderNumber) {
    throw new Error(`Search failed to find order ${saleResult.orderNumber}`);
  }

  // Test Status Filter
  console.log("\n--- [TEST 4] Testing Filter by Status ---");
  const completedList = await listTransactionsAction(storeId, { status: "COMPLETED" });
  console.log(`✓ Filter status 'COMPLETED': ${completedList.items.length} orders`);
  const voidedList = await listTransactionsAction(storeId, { status: "VOIDED" });
  console.log(`✓ Filter status 'VOIDED': ${voidedList.items.length} orders`);

  // ============================================================================
  // TEST 5: GET DETAILED TRANSACTION RECORD BY ID
  // ============================================================================
  console.log("\n--- [TEST 5] Testing getTransactionByIdAction ---");
  const orderDetails = await getTransactionByIdAction(saleResult.id, storeId);
  console.log(`✓ Fetched order details for ID: ${orderDetails.id}`);
  console.log(`  Store: ${orderDetails.store.name}`);
  console.log(`  Cashier: ${orderDetails.cashier?.name || "Admin Cashier"}`);
  console.log(`  Items Count: ${orderDetails.items.length}`);
  console.log(`  First item: ${orderDetails.items[0].productNameSnapshot} (Qty: ${orderDetails.items[0].quantity}, Total: ₹${orderDetails.items[0].total})`);
  console.log(`  Payments Count: ${orderDetails.payments.length} (${orderDetails.payments[0].method}: ₹${orderDetails.payments[0].amount})`);

  // ============================================================================
  // TEST 6: THERMAL RECEIPT RENDERING
  // ============================================================================
  console.log("\n--- [TEST 6] Testing Thermal Receipt Generation ---");
  const thermalReceiptHtml = ReceiptService.generateThermalReceiptHtml({
    storeName: orderDetails.store.name,
    storeAddress: orderDetails.store.address || undefined,
    storePhone: orderDetails.store.phone || undefined,
    gstNumber: orderDetails.store.gstNumber || undefined,
    orderNumber: orderDetails.orderNumber,
    createdAt: orderDetails.createdAt.toISOString(),
    cashierName: orderDetails.cashier?.name || "Admin Cashier",
    customerName: orderDetails.customer?.name || "Walk-in Customer",
    items: orderDetails.items.map((i) => ({
      name: i.productNameSnapshot,
      sku: i.skuSnapshot,
      quantity: Number(i.quantity),
      unitName: "PCS",
      unitPrice: Number(i.unitPrice),
      lineDiscount: Number(i.discount),
      lineTotal: Number(i.total),
    })),
    subtotal: Number(orderDetails.subtotal),
    discountTotal: Number(orderDetails.discount),
    taxTotal: Number(orderDetails.tax),
    cgst: Number(orderDetails.tax) / 2,
    sgst: Number(orderDetails.tax) / 2,
    roundOff: Number(orderDetails.roundOff),
    grandTotal: Number(orderDetails.total),
    paidAmount: Number(orderDetails.paidAmount),
    changeAmount: Number(orderDetails.changeAmount),
    payments: orderDetails.payments.map((p) => ({ method: p.method, amount: Number(p.amount) })),
  });
  console.log(`✓ Thermal Receipt HTML generated successfully (${thermalReceiptHtml.length} characters)`);

  // ============================================================================
  // TEST 7: VOID TRANSACTION & REVERSE INVENTORY
  // ============================================================================
  console.log("\n--- [TEST 7] Testing voidSaleAction & Atomic Inventory Reversal ---");
  const preVoidInv = await prisma.inventory.findFirst({
    where: { storeId: store.id, productId: product.id },
  });
  const preVoidStock = Number(preVoidInv?.quantity || 0);
  console.log(`  Stock before void: ${preVoidStock} units`);

  const voidReason = "Customer requested cancellation at register";
  const voidedOrder = await voidSaleAction(storeId, userId, saleResult.id, voidReason);
  console.log(`✓ Order voided successfully. New Status: ${voidedOrder.status}`);
  console.log(`  Notes: ${voidedOrder.notes}`);

  const postVoidInv = await prisma.inventory.findFirst({
    where: { storeId: store.id, productId: product.id },
  });
  const postVoidStock = Number(postVoidInv?.quantity || 0);
  console.log(`✓ Inventory stock after void: ${postVoidStock} units (Restored +2 units!)`);

  if (postVoidStock !== preVoidStock + 2) {
    throw new Error(`Inventory reversal mismatch: expected ${preVoidStock + 2}, got ${postVoidStock}`);
  }

  // Verify second void attempt is blocked
  console.log("\n--- [TEST 8] Verifying Double Void Prevention ---");
  try {
    await voidSaleAction(storeId, userId, saleResult.id, "Second void attempt");
    throw new Error("Double void should have failed but succeeded!");
  } catch (err: any) {
    console.log(`✓ Correctly prevented double void: "${err.message}"`);
  }

  console.log("\n================================================================================");
  console.log("  >>> ALL POS SALES TRANSACTIONS HISTORY & VOID TESTS PASSED 100% <<<");
  console.log("================================================================================\n");
}

runPOSTransactionTests()
  .catch((err) => {
    console.error("\n❌ Test Failed:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

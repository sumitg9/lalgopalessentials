import { prisma } from "../src/lib/prisma";
import { InventoryCostingService } from "../src/modules/inventory/services/inventory-costing.service";
import { PurchaseService } from "../src/modules/purchases/services/purchase.service";
import { ReportService } from "../src/modules/reports/services/report.service";

async function runInventoryCostingTests() {
  console.log("==================================================");
  console.log("STARTING PHASE 13.5 INVENTORY COSTING TEST SUITE");
  console.log("==================================================");

  // 1. Ensure test store, supplier, and product exist
  let store = await prisma.store.findFirst();
  if (!store) {
    store = await prisma.store.create({
      data: {
        name: "Lalgopal Essentials Test Store",
        code: `TST_${Date.now()}`,
      },
    });
  }

  let supplier = await prisma.supplier.findFirst({ where: { storeId: store.id } });
  if (!supplier) {
    supplier = await prisma.supplier.create({
      data: {
        storeId: store.id,
        name: "Test Wholesaler Pvt Ltd",
        phone: "9876543210",
      },
    });
  }

  const testSku = `TEST-RICE-${Date.now().toString().slice(-4)}`;
  const product = await prisma.product.create({
    data: {
      storeId: store.id,
      name: "Super Basmati Rice (1kg)",
      slug: `super-basmati-${Date.now()}`,
      sku: testSku,
      purchasePrice: 50,
      sellingPrice: 70,
      mrp: 80,
    },
  });

  console.log(`\n[STEP 1] Created test product: ${product.name} (SKU: ${product.sku}, ID: ${product.id})`);

  // 2. Receive Purchase Batch #1: 100 units @ ₹50
  console.log("\n[STEP 2] Inwarding Purchase Batch #1 (100 units @ ₹50/unit)...");
  await InventoryCostingService.receivePurchase({
    storeId: store.id,
    supplierId: supplier.id,
    items: [
      {
        productId: product.id,
        quantity: 100,
        unitCost: 50,
        batchNumber: `BATCH-01-${testSku}`,
        notes: "First shipment 100kg @ 50",
      },
    ],
  });

  // 3. Receive Purchase Batch #2: 100 units @ ₹52
  console.log("\n[STEP 3] Inwarding Purchase Batch #2 (100 units @ ₹52/unit)...");
  await InventoryCostingService.receivePurchase({
    storeId: store.id,
    supplierId: supplier.id,
    items: [
      {
        productId: product.id,
        quantity: 100,
        unitCost: 52,
        batchNumber: `BATCH-02-${testSku}`,
        notes: "Second shipment 100kg @ 52",
      },
    ],
  });

  // Verify batches and moving average cost
  const batchesAfterInward = await InventoryCostingService.getProductBatches(store.id, product.id);
  console.log(`Active batches recorded: ${batchesAfterInward.length}`);
  if (batchesAfterInward.length !== 2) throw new Error("Expected 2 active batches");

  const productRefreshed = await prisma.product.findUnique({ where: { id: product.id } });
  console.log(`Product Average Cost after 2 inwards: ₹${Number(productRefreshed?.averageCost)} (Expected: ₹51.00)`);
  if (Number(productRefreshed?.averageCost) !== 51) {
    throw new Error(`Expected average cost to be 51.00, got ${productRefreshed?.averageCost}`);
  }

  // 4. Test FIFO Consumption of 120 units
  console.log("\n[STEP 4] Executing FIFO Consumption of 120 units...");
  // Create simulated order & orderItem
  const testOrder = await prisma.order.create({
    data: {
      storeId: store.id,
      orderNumber: `ORD-COST-${Date.now().toString().slice(-4)}`,
      subtotal: 120 * 70,
      total: 120 * 70,
      status: "COMPLETED",
      paymentStatus: "PAID",
    },
  });

  const testOrderItem = await prisma.orderItem.create({
    data: {
      orderId: testOrder.id,
      productId: product.id,
      productNameSnapshot: product.name,
      skuSnapshot: product.sku,
      quantity: 120,
      unitPrice: 70,
      mrp: 80,
      total: 120 * 70,
    },
  });

  const fifoResult = await InventoryCostingService.consumeFIFO({
    storeId: store.id,
    productId: product.id,
    quantity: 120,
    orderItemId: testOrderItem.id,
  });

  console.log(`FIFO Consumed Units: ${fifoResult.totalQuantityConsumed}`);
  console.log(`Total FIFO COGS: ₹${fifoResult.totalCOGS} (Expected: ₹6040.00)`);
  console.log(`Allocations Count: ${fifoResult.allocations.length}`);
  fifoResult.allocations.forEach((a, i) => {
    console.log(`  - Allocation #${i + 1}: ${a.quantityAllocated} units @ ₹${a.unitCost} = ₹${a.totalCost} (Batch: ${a.batchNumber})`);
  });

  if (fifoResult.totalCOGS !== 6040) {
    throw new Error(`Expected Total COGS to be 6040, got ${fifoResult.totalCOGS}`);
  }

  if (fifoResult.allocations.length !== 2) {
    throw new Error(`Expected 2 batch allocations, got ${fifoResult.allocations.length}`);
  }

  // Update order item with exact COGS
  await prisma.orderItem.update({
    where: { id: testOrderItem.id },
    data: {
      unitCost: fifoResult.averageUnitCost,
      cogs: fifoResult.totalCOGS,
      grossProfit: Number(testOrderItem.total) - fifoResult.totalCOGS,
    },
  });

  // Verify remaining batches: Batch #1 should have 0, Batch #2 should have 80
  const batchesAfterSale = await InventoryCostingService.getProductBatches(store.id, product.id);
  const b1 = batchesAfterSale.find((b) => b.batchNumber === `BATCH-01-${testSku}`);
  const b2 = batchesAfterSale.find((b) => b.batchNumber === `BATCH-02-${testSku}`);
  console.log(`Batch #1 remaining: ${b1?.quantityRemaining} units (Expected: 0)`);
  console.log(`Batch #2 remaining: ${b2?.quantityRemaining} units (Expected: 80)`);

  if (b1?.quantityRemaining !== 0 || b2?.quantityRemaining !== 80) {
    throw new Error("Batch remaining quantities do not match FIFO deduction expected values");
  }

  // 5. Test Stock Valuation
  console.log("\n[STEP 5] Testing Stock Valuation Calculation...");
  const valuation = await InventoryCostingService.calculateInventoryValuation(store.id);
  console.log(`Total Remaining Cost Valuation: ₹${valuation.totalCostValuation}`);
  console.log(`Total Remaining Retail Valuation: ₹${valuation.totalRetailValuation}`);

  // 6. Test Cancellation & Batch Restoration
  console.log("\n[STEP 6] Testing Order Cancellation & Batch Restoration...");
  await InventoryCostingService.restoreBatch({
    orderItemId: testOrderItem.id,
    reason: "Test cancellation",
  });

  const batchesAfterRestore = await InventoryCostingService.getProductBatches(store.id, product.id);
  const b1Restored = batchesAfterRestore.find((b) => b.batchNumber === `BATCH-01-${testSku}`);
  const b2Restored = batchesAfterRestore.find((b) => b.batchNumber === `BATCH-02-${testSku}`);
  console.log(`Batch #1 after restore: ${b1Restored?.quantityRemaining} units (Expected: 100)`);
  console.log(`Batch #2 after restore: ${b2Restored?.quantityRemaining} units (Expected: 100)`);

  if (b1Restored?.quantityRemaining !== 100 || b2Restored?.quantityRemaining !== 100) {
    throw new Error("Batch remaining quantities failed to restore properly after cancellation");
  }

  // Clean up test data
  await prisma.orderItemBatchAllocation.deleteMany({ where: { orderItemId: testOrderItem.id } });
  await prisma.orderItem.delete({ where: { id: testOrderItem.id } });
  await prisma.order.delete({ where: { id: testOrder.id } });
  await prisma.inventoryBatch.deleteMany({ where: { productId: product.id } });
  await prisma.inventoryTransaction.deleteMany({ where: { productId: product.id } });
  await prisma.inventory.deleteMany({ where: { productId: product.id } });
  await prisma.product.delete({ where: { id: product.id } });

  console.log("\n==================================================");
  console.log("✅ ALL PHASE 13.5 INVENTORY COSTING TESTS PASSED 100%");
  console.log("==================================================");
}

runInventoryCostingTests()
  .catch((err) => {
    console.error("\n❌ TEST SUITE FAILED:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

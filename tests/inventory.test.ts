import { getStockStatus } from "../src/modules/inventory/utils/stock-status";
import { calculateWeightedAverageCost } from "../src/modules/inventory/utils/cost-calculator";
import { InventoryImportService } from "../src/modules/inventory/services/inventory-import.service";
import { InventoryExportService } from "../src/modules/inventory/services/inventory-export.service";
import { userHasPermission } from "../src/lib/auth-guards";
import { UserSession } from "../src/types";
import { Prisma } from "@prisma/client";

async function runInventoryTests() {
  console.log("🧪 Running Phase 5 Inventory Management Test Suite...\n");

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

  // 1. Stock Status Resolution Logic Tests
  console.log("1. Stock Status Resolver Utility Tests:");
  assert(getStockStatus(50, 10, 20) === "IN_STOCK", "Stock 50 > 20 is IN_STOCK");
  assert(getStockStatus(15, 10, 20) === "LOW_STOCK", "Stock 15 (between min 10 & reorder 20) is LOW_STOCK");
  assert(getStockStatus(5, 10, 20) === "CRITICAL", "Stock 5 (below min 10) is CRITICAL");
  assert(getStockStatus(0, 10, 20) === "OUT_OF_STOCK", "Stock 0 is OUT_OF_STOCK");
  assert(getStockStatus(-2, 10, 20) === "NEGATIVE", "Stock -2 is NEGATIVE");

  // 2. Decimal Weighted Average Cost Calculator Tests
  console.log("\n2. Weighted Average Cost Calculator Tests:");
  // Existing: 100 units @ ₹10 = ₹1000. Incoming: 50 units @ ₹16 = ₹800. Total: 150 units, ₹1800 -> Avg = ₹12
  const newCost = calculateWeightedAverageCost(100, 10, 50, 16);
  assert(newCost.equals(new Prisma.Decimal(12)), "Weighted average cost correctly calculated (100@10 + 50@16 = 150@12)");

  // 3. Opening Stock Import Validator Tests
  console.log("\n3. Opening Stock Import Validator Tests:");
  const importRows = [
    { rowNumber: 2, sku: "SKU-GRC-001", openingStock: 100, unitCost: 450 },
    { rowNumber: 3, sku: "SKU-GRC-001", openingStock: 50, unitCost: 320 }, // Duplicate SKU
    { rowNumber: 4, sku: "SKU-GRC-002", openingStock: -10, unitCost: 100 }, // Negative stock error
  ];
  const importVal = InventoryImportService.validateImportRows(importRows);
  assert(importVal.errorCount >= 2, "Import validator flags duplicate SKU and negative stock errors");

  // 4. Inventory CSV Export Tests
  console.log("\n4. Inventory CSV Export Tests:");
  const mockInventoryItems = [
    {
      id: "inv_1",
      storeId: "store_delhi_01",
      storeName: "Delhi Main Store",
      productId: "prod_1",
      productName: "Basmati Rice 5kg Pack",
      sku: "SKU-GRC-001",
      primaryBarcode: "8901001000011",
      categoryName: "Grocery",
      unitName: "PACK",
      decimalAllowed: false,
      quantity: 100,
      reservedQuantity: 5,
      availableQuantity: 95,
      minimumStock: 10,
      maximumStock: 200,
      reorderQuantity: 50,
      averageCost: 450.0,
      sellingPrice: 540.0,
      inventoryValue: 45000.0,
      status: "IN_STOCK" as const,
      allowNegativeStock: false,
      updatedAt: new Date().toISOString(),
    },
  ];

  const csv = InventoryExportService.exportInventoryCSV(mockInventoryItems);
  assert(csv.includes("Basmati Rice 5kg Pack"), "CSV export contains product name");
  assert(csv.includes("SKU-GRC-001"), "CSV export contains SKU");
  assert(csv.includes("45000.00"), "CSV export contains total inventory valuation amount");

  // 5. RBAC Inventory Permissions
  console.log("\n5. RBAC Inventory Permission Checks:");
  const cashierSession: UserSession = {
    id: "usr_cashier",
    name: "Cashier Dave",
    email: "cashier@lalgopal.com",
    storeId: "store_delhi_01",
    roles: ["CASHIER"],
    permissions: ["inventory.view"],
    isSuperAdmin: false,
    isActive: true,
  };

  assert(userHasPermission(cashierSession, "inventory.view") === true, "Cashier allowed inventory.view");
  assert(userHasPermission(cashierSession, "inventory.adjust") === false, "Cashier denied inventory.adjust");
  assert(userHasPermission(cashierSession, "inventory.transfer") === false, "Cashier denied inventory.transfer");
  assert(userHasPermission(cashierSession, "inventory.export") === false, "Cashier denied inventory.export");

  console.log(`\n🎉 All ${passedTests}/${totalTests} Phase 5 Inventory Tests PASSED Successfully!\n`);
}

runInventoryTests().catch((err) => {
  console.error("❌ Inventory Test Suite Execution Failed:", err);
  process.exit(1);
});

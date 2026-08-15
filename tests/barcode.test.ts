import {
  calculateEAN13CheckDigit,
  validateEAN13,
  calculateEAN8CheckDigit,
  validateEAN8,
  calculateUPCACheckDigit,
  validateUPCA,
  validateBarcode,
} from "../src/modules/barcode/validators/checksum-validator";
import { BarcodeGeneratorService } from "../src/modules/barcode/services/barcode-generator.service";
import { BarcodeImportService } from "../src/modules/barcode/services/barcode-import.service";
import { BarcodeExportService } from "../src/modules/barcode/services/barcode-export.service";
import { userHasPermission } from "../src/lib/auth-guards";
import { UserSession } from "../src/types";

async function runBarcodeTests() {
  console.log("🧪 Running Phase 6 Barcode Infrastructure Test Suite...\n");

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

  // 1. EAN-13 Check Digit & Validation Tests
  console.log("1. EAN-13 Mathematical Check Digit & Validation Tests:");
  assert(calculateEAN13CheckDigit("890100100001") === 8, "EAN-13 check digit for 890100100001 is 8");
  assert(validateEAN13("8901001000018") === true, "Valid EAN-13 8901001000018 passes validation");
  assert(validateEAN13("8901001000019") === false, "Invalid EAN-13 8901001000019 fails checksum validation");

  // 2. EAN-8 Check Digit & Validation Tests
  console.log("\n2. EAN-8 Mathematical Check Digit & Validation Tests:");
  assert(calculateEAN8CheckDigit("9912345") === 1, "EAN-8 check digit for 9912345 is 1");
  assert(validateEAN8("99123451") === true, "Valid EAN-8 99123451 passes validation");
  assert(validateEAN8("99123450") === false, "Invalid EAN-8 99123450 fails checksum validation");

  // 3. UPC-A Check Digit & Validation Tests
  console.log("\n3. UPC-A Mathematical Check Digit & Validation Tests:");
  assert(calculateUPCACheckDigit("01234567890") === 5, "UPC-A check digit for 01234567890 is 5");
  assert(validateUPCA("012345678905") === true, "Valid UPC-A 012345678905 passes validation");
  assert(validateUPCA("012345678900") === false, "Invalid UPC-A 012345678900 fails checksum validation");

  // 4. Barcode Generator Engine Tests
  console.log("\n4. Barcode Generator Engine Tests:");
  const genEan13 = BarcodeGeneratorService.generateEAN13("890");
  assert(genEan13.length === 13, "Generated EAN-13 is 13 digits long");
  assert(validateEAN13(genEan13) === true, "Generated EAN-13 passes mathematical checksum verification");

  const genEan8 = BarcodeGeneratorService.generateEAN8("99");
  assert(genEan8.length === 8, "Generated EAN-8 is 8 digits long");
  assert(validateEAN8(genEan8) === true, "Generated EAN-8 passes mathematical checksum verification");

  // 5. Barcode Import Validator Tests
  console.log("\n5. Barcode Import Validator Tests:");
  const importRows = [
    { rowNumber: 2, sku: "SKU-GRC-001", barcode: "8901001000018", type: "EAN13" as const, isPrimary: true },
    { rowNumber: 3, sku: "SKU-GRC-002", barcode: "8901001000018", type: "EAN13" as const, isPrimary: true }, // Duplicate
    { rowNumber: 4, sku: "SKU-GRC-003", barcode: "8901001000019", type: "EAN13" as const, isPrimary: true }, // Bad checksum
  ];

  const importVal = BarcodeImportService.validateImportRows(importRows);
  assert(importVal.validCount === 1, "Import validator correctly identifies 1 valid row");
  assert(importVal.errorCount === 2, "Import validator flags duplicate barcode and invalid check digit");

  // 6. Barcode Export Exporter Tests
  console.log("\n6. Barcode Export Formatting Tests:");
  const mockBarcodes = [
    {
      id: "b_1",
      storeId: "store_delhi_01",
      productId: "prod_1",
      productName: "Basmati Rice 5kg Pack",
      sku: "SKU-GRC-001",
      barcode: "8901001000011",
      type: "EAN13" as const,
      isPrimary: true,
      isActive: true,
      categoryName: "Grocery",
      brandName: "Fresh Harvest",
      sellingPrice: 540.0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  const csv = BarcodeExportService.exportBarcodesCSV(mockBarcodes);
  assert(csv.includes("8901001000011"), "CSV export includes barcode string");
  assert(csv.includes("Basmati Rice 5kg Pack"), "CSV export includes product name");
  assert(csv.includes("540.00"), "CSV export includes selling price");

  // 7. RBAC Barcode Permissions
  console.log("\n7. RBAC Barcode Permission Checks:");
  const cashierSession: UserSession = {
    id: "usr_cashier",
    name: "Cashier Dave",
    email: "cashier@lalgopal.com",
    storeId: "store_delhi_01",
    roles: ["CASHIER"],
    permissions: ["barcode.view", "barcode.scan"],
    isSuperAdmin: false,
    isActive: true,
  };

  assert(userHasPermission(cashierSession, "barcode.scan") === true, "Cashier allowed barcode.scan");
  assert(userHasPermission(cashierSession, "barcode.create") === false, "Cashier denied barcode.create");
  assert(userHasPermission(cashierSession, "barcode.delete") === false, "Cashier denied barcode.delete");
  assert(userHasPermission(cashierSession, "barcode.import") === false, "Cashier denied barcode.import");

  console.log(`\n🎉 All ${passedTests}/${totalTests} Phase 6 Barcode Tests PASSED Successfully!\n`);
}

runBarcodeTests().catch((err) => {
  console.error("❌ Barcode Test Suite Execution Failed:", err);
  process.exit(1);
});

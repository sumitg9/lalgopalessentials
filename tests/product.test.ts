import { ProductService } from "../src/modules/products/services/product.service";
import { CategoryService } from "../src/modules/products/services/category.service";
import { BrandService } from "../src/modules/products/services/brand.service";
import { UnitService } from "../src/modules/products/services/unit.service";
import { ProductImportService } from "../src/modules/products/services/product-import.service";
import { ProductExportService } from "../src/modules/products/services/product-export.service";
import { generateAutomaticSKU } from "../src/modules/products/utils/sku-generator";
import { userHasPermission } from "../src/lib/auth-guards";
import { UserSession } from "../src/types";

async function runProductTests() {
  console.log("🧪 Running Phase 4 Product Management Test Suite...\n");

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

  // 1. SKU Generator Tests
  console.log("1. SKU Generator Utility Tests:");
  const sku = generateAutomaticSKU("Grocery", "Fortune", "Basmati Rice");
  assert(typeof sku === "string" && sku.length > 5, "Generated SKU is a valid non-empty string");
  assert(sku.startsWith("GRO-FOR-"), "Generated SKU starts with category and brand prefix");

  // 2. Category Circular Relationship Prevention Tests
  console.log("\n2. Category Hierarchy & Circular Parent Prevention Tests:");
  // Circular parent test check
  const isSelfCircular = await CategoryService.checkCircularParent("cat_100", "cat_100");
  assert(isSelfCircular === true, "Self-parent relationship detected as circular");

  // 3. Product Catalog Import Validation Tests
  console.log("\n3. Product Catalog Import Validation Tests:");
  const mockImportRows = [
    { rowNumber: 2, name: "Basmati Rice 5kg", sku: "SKU-GRC-001", purchasePrice: 450, sellingPrice: 540, mrp: 580, taxRate: 5 },
    { rowNumber: 3, name: "Duplicate Rice", sku: "SKU-GRC-001", purchasePrice: 400, sellingPrice: 500, mrp: 550, taxRate: 5 }, // Duplicate SKU
    { rowNumber: 4, name: "", sku: "SKU-GRC-002", purchasePrice: 100, sellingPrice: 150, mrp: 160, taxRate: 5 }, // Missing Name
  ];

  const validation = ProductImportService.validateImportRows(mockImportRows);
  assert(validation.errorCount >= 2, "Import validator detects row-level errors (duplicate SKU & missing name)");
  assert(validation.errors.some((e) => e.field === "sku"), "Duplicate SKU error flagged accurately");

  // 4. Product Catalog Export Tests
  console.log("\n4. Product Catalog Export CSV Tests:");
  const mockExportList = [
    {
      id: "prod_1",
      name: "Basmati Rice 5kg Pack",
      sku: "SKU-GRC-001",
      slug: "basmati-rice-5kg",
      categoryName: "Grocery",
      brandName: "Fortune",
      unitName: "PACK",
      purchasePrice: 450,
      sellingPrice: 540,
      mrp: 580,
      taxRate: 5,
      trackInventory: true,
      isActive: true,
      primaryBarcode: "8901001000011",
      updatedAt: new Date().toISOString(),
    },
  ];

  const csv = ProductExportService.exportProductsCSV(mockExportList);
  assert(csv.includes("Basmati Rice 5kg Pack"), "CSV export contains product name");
  assert(csv.includes("SKU-GRC-001"), "CSV export contains SKU");
  assert(csv.includes("8901001000011"), "CSV export contains primary barcode");

  // 5. RBAC Product Permission Server Checks
  console.log("\n5. RBAC Product Permission Checks:");
  const mockCashier: UserSession = {
    id: "usr_cashier",
    name: "Cashier Dave",
    email: "cashier@lalgopal.com",
    storeId: "store_delhi_01",
    roles: ["CASHIER"],
    permissions: ["products.view"],
    isSuperAdmin: false,
    isActive: true,
  };

  assert(userHasPermission(mockCashier, "products.view") === true, "Cashier allowed products.view");
  assert(userHasPermission(mockCashier, "products.create") === false, "Cashier denied products.create");
  assert(userHasPermission(mockCashier, "products.delete") === false, "Cashier denied products.delete");

  console.log(`\n🎉 All ${passedTests}/${totalTests} Phase 4 Product Tests PASSED Successfully!\n`);
}

runProductTests().catch((err) => {
  console.error("❌ Test Suite Execution Failed:", err);
  process.exit(1);
});

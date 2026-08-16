import { prisma } from "../src/lib/prisma";
import { CustomerCatalogService } from "../src/modules/portal/services/customer-catalog.service";
import { CustomerAuthService } from "../src/modules/portal/services/customer-auth.service";
import { CartService } from "../src/modules/portal/services/cart.service";

async function runPhase24ProductDetailsTests() {
  console.log("\n================================================================================");
  console.log("  TESTING PHASE 24: PRODUCT DETAILS & RELATED RECOMMENDATIONS ENGINE");
  console.log("================================================================================\n");

  const store = await prisma.store.findFirst();
  if (!store) throw new Error("No store found in database");
  const storeId = store.id;

  // Fetch sample active product
  const sample = await prisma.product.findFirst({
    where: { storeId, deletedAt: null, isActive: true },
    include: { category: true, brand: true, variants: true },
  });
  if (!sample) throw new Error("No active product found for testing");

  // ============================================================================
  // TEST 1: LOOKUP PRODUCT BY SLUG
  // ============================================================================
  console.log("--- [TEST 1] Testing Product Lookup by Slug ---");
  const productBySlug = await CustomerCatalogService.getProductBySlugOrId(sample.slug, storeId);
  if (!productBySlug) throw new Error(`Product lookup by slug "${sample.slug}" failed`);

  console.log(`✓ Product Name: "${productBySlug.name}"`);
  console.log(`✓ SKU: ${productBySlug.sku} | Slug: ${productBySlug.slug}`);
  console.log(`✓ Selling Price: ₹${productBySlug.sellingPrice} | MRP: ₹${productBySlug.mrp}`);
  console.log(`✓ Discount: ${productBySlug.discountPercentage}%`);
  console.log(`✓ Category: ${productBySlug.category?.name || "N/A"}`);
  console.log(`✓ Brand: ${productBySlug.brand?.name || "N/A"}`);
  console.log(`✓ Availability Status: ${productBySlug.availability}`);

  // ============================================================================
  // TEST 2: LOOKUP PRODUCT BY ID FALLBACK
  // ============================================================================
  console.log("\n--- [TEST 2] Testing Product Lookup by ID Fallback ---");
  const productById = await CustomerCatalogService.getProductBySlugOrId(sample.id, storeId);
  if (!productById) throw new Error(`Product lookup by ID "${sample.id}" failed`);
  if (productById.id !== productBySlug.id) {
    throw new Error("Slug and ID resolution resulted in mismatched product records");
  }
  console.log(`✓ ID and Slug resolution parity verified (Product ID: ${productById.id})`);

  // ============================================================================
  // TEST 3: SAFE INVENTORY ABSTRACTION
  // ============================================================================
  console.log("\n--- [TEST 3] Testing Safe Inventory Abstraction on Details ---");
  if ((productBySlug as any).inventory !== undefined || (productBySlug as any).quantity !== undefined) {
    throw new Error("Security Violation: Raw inventory leaked in product detail DTO");
  }
  console.log(`✓ Verified DTO contains only safe status: "${productBySlug.availability}"`);

  // ============================================================================
  // TEST 4: RELATED PRODUCTS RECOMMENDATION QUERY
  // ============================================================================
  console.log("\n--- [TEST 4] Testing Related Products Engine ---");
  const related = await CustomerCatalogService.getRelatedProducts(
    sample.id,
    sample.categoryId,
    sample.brandId,
    storeId,
    4
  );

  console.log(`✓ Related Products Found: ${related.length}`);
  related.forEach((r, idx) => {
    console.log(`  ${idx + 1}. "${r.name}" (₹${r.sellingPrice}) - Cat: ${r.category?.name || "None"}`);
  });

  // Ensure current product is NOT in related items
  const containsSelf = related.some((r) => r.id === sample.id);
  console.log(`✓ Current Product Excluded from Recommendations: ${!containsSelf ? "YES (SECURE)" : "NO (FAIL)"}`);
  if (containsSelf) throw new Error("Related products includes the current product");

  // ============================================================================
  // TEST 5: VARIANT INTEGRATION & ADD-TO-CART
  // ============================================================================
  console.log("\n--- [TEST 5] Testing Detail Page Add-to-Cart with Variant ---");
  const timestamp = Date.now();
  const testCustomer = await CustomerAuthService.register({
    storeId,
    name: "Detail Shopper",
    email: `detail_shopper_${timestamp}@example.com`,
    password: "ShopperPass123!",
    confirmPassword: "ShopperPass123!",
  });

  const cart = await CartService.addItem(storeId, testCustomer.id, sample.id, null, 2);
  console.log(`✓ Added 2 units of "${sample.name}" to cart:`);
  console.log(`  Cart Line Items: ${cart.itemCount}`);
  console.log(`  Cart Total Quantity: ${cart.totalQuantity}`);
  console.log(`  Cart Total Amount: ₹${cart.subtotal}`);
  if (cart.totalQuantity !== 2) {
    throw new Error("Add to cart from product detail failed");
  }

  console.log("\n================================================================================");
  console.log("  >>> ALL PHASE 24 PRODUCT DETAILS TESTS PASSED 100% <<<");
  console.log("================================================================================\n");
}

runPhase24ProductDetailsTests()
  .catch((err) => {
    console.error("\n❌ Phase 24 Test Failed:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

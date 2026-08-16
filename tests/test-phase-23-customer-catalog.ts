import { prisma } from "../src/lib/prisma";
import { CustomerCatalogService } from "../src/modules/portal/services/customer-catalog.service";
import { CustomerAuthService } from "../src/modules/portal/services/customer-auth.service";
import { CartService } from "../src/modules/portal/services/cart.service";

async function runPhase23CustomerCatalogTests() {
  console.log("\n================================================================================");
  console.log("  TESTING PHASE 23: CUSTOMER PRODUCT CATALOG & E-COMMERCE ENGINE");
  console.log("================================================================================\n");

  const store = await prisma.store.findFirst();
  if (!store) throw new Error("No store found in database");
  const storeId = store.id;

  // ============================================================================
  // TEST 1: CATALOG PAGINATION & FACET AGGREGATION
  // ============================================================================
  console.log("--- [TEST 1] Testing Catalog Pagination & Facets ---");
  const catalogPage1 = await CustomerCatalogService.listProducts({
    storeId,
    page: 1,
    limit: 8,
  });

  console.log(`✓ Total Products: ${catalogPage1.total}`);
  console.log(`✓ Returned on Page 1: ${catalogPage1.products.length} products`);
  console.log(`✓ Total Pages: ${catalogPage1.totalPages}`);
  console.log(`✓ Category Facets Count: ${catalogPage1.facets.categories.length}`);
  console.log(`✓ Brand Facets Count: ${catalogPage1.facets.brands.length}`);

  if (catalogPage1.products.length === 0) {
    throw new Error("No products returned in catalog query");
  }

  // ============================================================================
  // TEST 2: STOCK AVAILABILITY ABSTRACTION
  // ============================================================================
  console.log("\n--- [TEST 2] Testing Stock Availability Abstraction ---");
  const firstProduct = catalogPage1.products[0];
  console.log(`✓ Product: "${firstProduct.name}" (SKU: ${firstProduct.sku})`);
  console.log(`  Selling Price: ₹${firstProduct.sellingPrice} | MRP: ₹${firstProduct.mrp}`);
  console.log(`  Discount: ${firstProduct.discountPercentage}% (Has Discount: ${firstProduct.hasDiscount})`);
  console.log(`  Availability Status: ${firstProduct.availability} (Is Available: ${firstProduct.isAvailable})`);

  // Verify that raw warehouse inventory numbers are NOT exposed in customer DTO
  if ((firstProduct as any).inventory !== undefined || (firstProduct as any).quantity !== undefined) {
    throw new Error("Security Violation: Raw warehouse inventory numbers leaked in customer DTO!");
  }
  console.log(`✓ Safe Inventory Abstraction: Verified zero raw stock quantities exposed.`);

  // ============================================================================
  // TEST 3: FULL-TEXT SEARCH
  // ============================================================================
  console.log("\n--- [TEST 3] Testing Full-Text Search ---");
  const searchTerm = firstProduct.name.split(" ")[0]; // First word of product name
  const searchResults = await CustomerCatalogService.listProducts({
    storeId,
    search: searchTerm,
  });

  console.log(`✓ Search for "${searchTerm}": Found ${searchResults.total} matches`);
  if (searchResults.total === 0) {
    throw new Error(`Search for "${searchTerm}" returned 0 results`);
  }

  // Search by SKU
  const skuResults = await CustomerCatalogService.listProducts({
    storeId,
    search: firstProduct.sku,
  });
  console.log(`✓ Search by SKU "${firstProduct.sku}": Found ${skuResults.total} matches`);
  if (skuResults.total === 0) {
    throw new Error(`Search by SKU "${firstProduct.sku}" failed`);
  }

  // ============================================================================
  // TEST 4: CATEGORY & BRAND FILTERING
  // ============================================================================
  console.log("\n--- [TEST 4] Testing Category & Brand Filtering ---");
  if (firstProduct.category) {
    const catResults = await CustomerCatalogService.listProducts({
      storeId,
      categoryId: firstProduct.category.id,
    });
    console.log(`✓ Filter by Category "${firstProduct.category.name}": Found ${catResults.total} items`);
    const allMatchCat = catResults.products.every((p) => p.category?.id === firstProduct.category?.id);
    if (!allMatchCat) throw new Error("Category filter returned mismatched products");
  }

  if (firstProduct.brand) {
    const brandResults = await CustomerCatalogService.listProducts({
      storeId,
      brandId: firstProduct.brand.id,
    });
    console.log(`✓ Filter by Brand "${firstProduct.brand.name}": Found ${brandResults.total} items`);
    const allMatchBrand = brandResults.products.every((p) => p.brand?.id === firstProduct.brand?.id);
    if (!allMatchBrand) throw new Error("Brand filter returned mismatched products");
  }

  // ============================================================================
  // TEST 5: SORTING MODES
  // ============================================================================
  console.log("\n--- [TEST 5] Testing Sorting Modes ---");
  
  // Price Low to High
  const lowToHigh = await CustomerCatalogService.listProducts({
    storeId,
    sortBy: "price_asc",
    limit: 10,
  });
  for (let i = 0; i < lowToHigh.products.length - 1; i++) {
    if (lowToHigh.products[i].sellingPrice > lowToHigh.products[i + 1].sellingPrice) {
      throw new Error("Sort price_asc ordering is incorrect");
    }
  }
  console.log(`✓ Price Ascending Sort Verified (Min: ₹${lowToHigh.products[0].sellingPrice} -> Max on page: ₹${lowToHigh.products[lowToHigh.products.length - 1].sellingPrice})`);

  // Price High to Low
  const highToLow = await CustomerCatalogService.listProducts({
    storeId,
    sortBy: "price_desc",
    limit: 10,
  });
  for (let i = 0; i < highToLow.products.length - 1; i++) {
    if (highToLow.products[i].sellingPrice < highToLow.products[i + 1].sellingPrice) {
      throw new Error("Sort price_desc ordering is incorrect");
    }
  }
  console.log(`✓ Price Descending Sort Verified (Max: ₹${highToLow.products[0].sellingPrice} -> Min on page: ₹${highToLow.products[highToLow.products.length - 1].sellingPrice})`);

  // ============================================================================
  // TEST 6: CUSTOMER ADD TO CART FROM CATALOG
  // ============================================================================
  console.log("\n--- [TEST 6] Testing Add-to-Cart Integration from Catalog ---");
  const timestamp = Date.now();
  const testCustomer = await CustomerAuthService.register({
    storeId,
    name: "Shopper Tester",
    email: `shopper_${timestamp}@example.com`,
    password: "ShopperPass123!",
    confirmPassword: "ShopperPass123!",
  });

  const cart = await CartService.addItem(storeId, testCustomer.id, firstProduct.id, null, 3);
  console.log(`✓ Added 3x "${firstProduct.name}" to cart:`);
  console.log(`  Cart Line Items: ${cart.itemCount}`);
  console.log(`  Cart Total Quantity: ${cart.totalQuantity}`);
  console.log(`  Cart Total Amount: ₹${cart.subtotal}`);
  if (cart.totalQuantity !== 3) {
    throw new Error("Add to cart total quantity mismatch");
  }

  console.log("\n================================================================================");
  console.log("  >>> ALL PHASE 23 CUSTOMER PRODUCT CATALOG TESTS PASSED 100% <<<");
  console.log("================================================================================\n");
}

runPhase23CustomerCatalogTests()
  .catch((err) => {
    console.error("\n❌ Phase 23 Test Failed:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

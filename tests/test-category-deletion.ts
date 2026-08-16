import { prisma } from "../src/lib/prisma";
import { CategoryService } from "../src/modules/products/services/category.service";

async function main() {
  console.log("================================================================================");
  console.log(">>> TESTING CATEGORY CREATION, PRODUCT ATTACHMENT & CLEAN DELETION <<<");
  console.log("================================================================================\n");

  const store = await prisma.store.findFirst();
  if (!store) throw new Error("Store not found");
  const storeId = store.id;

  // 1. Create a parent category
  const parentSlug = `test-cat-parent-${Date.now()}`;
  const parentCategory = await prisma.category.create({
    data: {
      storeId,
      name: `Test Parent ${Date.now()}`,
      slug: parentSlug,
      isActive: true,
    },
  });
  console.log(`✓ Created test parent category: ${parentCategory.name} (ID: ${parentCategory.id})`);

  // 2. Create a child subcategory
  const childSlug = `test-cat-child-${Date.now()}`;
  const childCategory = await prisma.category.create({
    data: {
      storeId,
      name: `Test Child ${Date.now()}`,
      slug: childSlug,
      parentId: parentCategory.id,
      isActive: true,
    },
  });
  console.log(`✓ Created test child subcategory: ${childCategory.name} (ID: ${childCategory.id})`);

  // 3. Create a test product assigned to this category
  const testProduct = await prisma.product.create({
    data: {
      storeId,
      name: `Test Product ${Date.now()}`,
      slug: `test-prod-${Date.now()}`,
      sku: `SKU-TEST-${Date.now()}`,
      categoryId: parentCategory.id,
      sellingPrice: 100,
      mrp: 120,
    },
  });
  console.log(`✓ Created test product: ${testProduct.name} assigned to category ${parentCategory.id}`);

  // 4. Delete the category using CategoryService.deleteCategory
  console.log("\nAttempting to delete parent category with assigned products and subcategories...");
  const deleteResult = await CategoryService.deleteCategory(parentCategory.id);
  console.log(`✓ Category delete result:`, deleteResult);

  // 5. Verify product was safely unassigned (categoryId set to null)
  const productAfter = await prisma.product.findUnique({
    where: { id: testProduct.id },
  });
  console.log(`✓ Product category after deletion: ${productAfter?.categoryId} (Expected: null)`);
  if (productAfter?.categoryId !== null) {
    throw new Error("Product was not safely unassigned upon category deletion");
  }

  // 6. Verify child subcategory was detached (parentId set to null)
  const childAfter = await prisma.category.findUnique({
    where: { id: childCategory.id },
  });
  console.log(`✓ Subcategory parent after deletion: ${childAfter?.parentId} (Expected: null)`);
  if (childAfter?.parentId !== null) {
    throw new Error("Subcategory was not safely detached upon parent category deletion");
  }

  // 7. Verify parent category no longer exists in database
  const parentAfter = await prisma.category.findUnique({
    where: { id: parentCategory.id },
  });
  console.log(`✓ Parent category existence check: ${parentAfter ? "Found" : "Deleted (Null)"}`);
  if (parentAfter !== null) {
    throw new Error("Parent category still exists in database");
  }

  // Clean up test child category and product
  await prisma.category.delete({ where: { id: childCategory.id } });
  await prisma.product.delete({ where: { id: testProduct.id } });
  console.log("✓ Cleaned up test child category and product");

  console.log("\n================================================================================");
  console.log(">>> CATEGORY DELETION TEST PASSED 100% <<<");
  console.log("================================================================================");
}

main()
  .catch((e) => {
    console.error("Test failed with error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import { prisma } from "../src/lib/prisma";
import { BarcodeService } from "../src/modules/barcode/services/barcode.service";

async function runBarcodeAutoCaptureTests() {
  console.log("\n================================================================================");
  console.log("  TESTING BARCODE AUTOMATIC CAPTURE & RESOLUTION");
  console.log("================================================================================\n");

  const store = await prisma.store.findFirst();
  if (!store) throw new Error("No active store found in database");
  const storeId = store.id;

  console.log(`Using Store: ${store.name} (ID: ${storeId})\n`);

  // 1. Fetch products with existing barcodes
  const barcodeRecord = await prisma.barcode.findFirst({
    where: { storeId },
    include: { product: true },
  });

  if (barcodeRecord) {
    console.log(`--- [TEST 1] Resolving Existing Barcode: "${barcodeRecord.barcode}" ---`);
    const res = await BarcodeService.resolveBarcode(barcodeRecord.barcode, storeId, "hardware");
    console.log(`✓ Status: ${res.status}`);
    console.log(`  Product: ${res.product?.name}`);
    console.log(`  SKU: ${res.product?.sku}`);
    console.log(`  Price: ₹${res.product?.sellingPrice}`);
    if (res.status !== "FOUND" || !res.product) {
      throw new Error(`Failed to resolve known barcode ${barcodeRecord.barcode}`);
    }
  }

  // 2. Test resolution by Product SKU fallback
  const sampleProduct = await prisma.product.findFirst({
    where: { storeId, deletedAt: null },
  });

  if (sampleProduct) {
    console.log(`\n--- [TEST 2] Resolving by Product SKU Fallback: "${sampleProduct.sku}" ---`);
    const resSku = await BarcodeService.resolveBarcode(sampleProduct.sku, storeId, "hardware");
    console.log(`✓ Status: ${resSku.status}`);
    console.log(`  Product Name: ${resSku.product?.name}`);
    if (resSku.status !== "FOUND" || resSku.product?.id !== sampleProduct.id) {
      throw new Error(`Failed to resolve product by SKU ${sampleProduct.sku}`);
    }
  }

  // 3. Test non-existent barcode handling
  console.log(`\n--- [TEST 3] Resolving Unknown Barcode: "UNKNOWN_99999" ---`);
  const resNotFound = await BarcodeService.resolveBarcode("UNKNOWN_99999", storeId, "hardware");
  console.log(`✓ Status: ${resNotFound.status} (Expected: NOT_FOUND)`);
  if (resNotFound.status !== "NOT_FOUND") {
    throw new Error("Expected NOT_FOUND for non-existent barcode");
  }

  console.log("\n================================================================================");
  console.log("  >>> ALL BARCODE AUTO-CAPTURE TESTS PASSED WITH 100% SUCCESS <<<");
  console.log("================================================================================\n");
}

runBarcodeAutoCaptureTests()
  .catch((err) => {
    console.error("\n❌ Barcode Test Failed:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

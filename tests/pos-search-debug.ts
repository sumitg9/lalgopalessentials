import { prisma } from "@/lib/prisma";
import { resolveStoreId } from "@/lib/store-resolver";
import { ProductService } from "@/modules/products/services/product.service";
import { BarcodeService } from "@/modules/barcode/services/barcode.service";

async function main() {
  console.log("🔍 Checking Store Resolver & Products in SQLite:");
  const resolvedStoreId = await resolveStoreId("store_delhi_01");
  console.log("Resolved storeId for 'store_delhi_01':", resolvedStoreId);

  const productsInStore = await prisma.product.findMany({
    where: { storeId: resolvedStoreId },
    select: { id: true, name: true, sku: true, storeId: true }
  });
  console.log(`Found ${productsInStore.length} products for store ${resolvedStoreId}`);

  console.log("\n🔍 Testing BarcodeService.resolveBarcode for various inputs:");
  const testInputs = ["8901030700018", "SKU-GRC-001", "rice", "Fortune Sunflower Oil"];

  for (const input of testInputs) {
    const res = await BarcodeService.resolveBarcode(input, "store_delhi_01", "manual");
    console.log(`resolveBarcode("${input}") -> status: ${res.status}, product: ${res.product?.name || "NONE"}`);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());

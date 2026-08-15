import { ProductService } from "@/modules/products/services/product.service";
import { CategoryService } from "@/modules/products/services/category.service";
import { RegisterService } from "@/modules/pos/services/register.service";
import { prisma } from "@/lib/prisma";

async function run() {
  const storeId = "store_delhi_01";
  const cashierId = "usr_admin";

  console.log("Testing loadData Promise.all...");

  try {
    const prodRes = await ProductService.listProducts(storeId, { page: 1, pageSize: 100 });
    console.log("prodRes success:", prodRes.products.length, "products");

    const catList = await CategoryService.listCategories(storeId);
    console.log("catList success:", catList.length, "categories");

    const regSession = await RegisterService.getCurrentSessionSummary(storeId, cashierId);
    console.log("regSession success:", regSession);

    console.log("All 3 services loaded cleanly!");
  } catch (err) {
    console.error("loadData ERROR:", err);
  }
}

run().catch(console.error).finally(() => prisma.$disconnect());

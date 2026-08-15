import { prisma } from "@/lib/prisma";
import { resolveStoreId } from "@/lib/store-resolver";

export interface SearchResultItem {
  id: string;
  title: string;
  subtitle: string;
  category: "Products" | "SKUs" | "Barcodes" | "Customers" | "Orders";
  href: string;
  badge?: string;
}

export class SearchService {
  /**
   * Executes a global search query across Products, Barcodes, SKUs, and Categories.
   * Resolves store multitenancy and falls back to the shared mock catalog if the DB is offline.
   */
  static async searchGlobal(
    query: string,
    storeId?: string
  ): Promise<SearchResultItem[]> {
    const q = query.trim();
    if (!q || q.length < 2) return [];

    const results: SearchResultItem[] = [];
    const seenProductIds = new Set<string>();

    try {
      let resolvedStoreId: string | undefined = undefined;
      if (storeId) {
        resolvedStoreId = await resolveStoreId(storeId);
      }

      // 1. Search Products by Name, SKU, Barcode, Category, or Brand
      const products = await prisma.product.findMany({
        where: {
          deletedAt: null,
          ...(resolvedStoreId ? { storeId: resolvedStoreId } : {}),
          OR: [
            { name: { contains: q } },
            { sku: { contains: q } },
            { barcodes: { some: { barcode: { contains: q } } } },
            { category: { name: { contains: q } } },
            { brand: { name: { contains: q } } },
          ],
        },
        include: {
          category: { select: { name: true } },
          brand: { select: { name: true } },
          barcodes: { select: { barcode: true, isPrimary: true } },
        },
        take: 8,
      });

      products.forEach((p) => {
        seenProductIds.add(p.id);
        const primaryBarcode = p.barcodes.find((b) => b.isPrimary)?.barcode || p.barcodes[0]?.barcode;
        const details = [
          `SKU: ${p.sku}`,
          p.category?.name,
          primaryBarcode ? `Barcode: ${primaryBarcode}` : null,
        ]
          .filter(Boolean)
          .join(" • ");

        const isSkuMatch = p.sku.toLowerCase().includes(q.toLowerCase());
        const isBarcodeMatch = p.barcodes.some((b) => b.barcode.includes(q));

        results.push({
          id: p.id,
          title: p.name,
          subtitle: details,
          category: isBarcodeMatch ? "Barcodes" : isSkuMatch ? "SKUs" : "Products",
          href: `/products/${p.id}`,
          badge: `₹${Number(p.sellingPrice).toFixed(2)}`,
        });
      });

      // 2. Search Barcodes directly if not already included
      if (results.length < 8) {
        const barcodes = await prisma.barcode.findMany({
          where: {
            barcode: { contains: q },
            ...(resolvedStoreId ? { storeId: resolvedStoreId } : {}),
          },
          include: {
            product: {
              select: {
                id: true,
                name: true,
                sku: true,
                sellingPrice: true,
              },
            },
          },
          take: 5,
        });

        barcodes.forEach((b) => {
          if (b.product && !seenProductIds.has(b.product.id)) {
            seenProductIds.add(b.product.id);
            results.push({
              id: b.id,
              title: b.product.name,
              subtitle: `Barcode: ${b.barcode} • SKU: ${b.product.sku}`,
              category: "Barcodes",
              href: `/products/${b.product.id}`,
              badge: `₹${Number(b.product.sellingPrice).toFixed(2)}`,
            });
          }
        });
      }
    } catch (_dbError) {
      // DB offline or table error — fall back to the shared mock catalog that the product table uses
      const { getMockProductsStore } = await import("@/modules/products/utils/mock-products");
      const ql = q.toLowerCase();
      const mockProducts = getMockProductsStore().filter(
        (p) =>
          p.name.toLowerCase().includes(ql) ||
          p.sku.toLowerCase().includes(ql) ||
          (p.primaryBarcode && p.primaryBarcode.toLowerCase().includes(ql)) ||
          (p.categoryName && p.categoryName.toLowerCase().includes(ql)) ||
          (p.brandName && p.brandName.toLowerCase().includes(ql))
      );

      mockProducts.slice(0, 8).forEach((p) => {
        const isSkuMatch = p.sku.toLowerCase().includes(ql);
        const isBarcodeMatch = p.primaryBarcode?.includes(q);

        results.push({
          id: p.id,
          title: p.name,
          subtitle: `SKU: ${p.sku} • ${p.categoryName || "Grocery"} • Barcode: ${p.primaryBarcode}`,
          category: isBarcodeMatch ? "Barcodes" : isSkuMatch ? "SKUs" : "Products",
          href: `/products/${p.id}`,
          badge: `₹${Number(p.sellingPrice).toFixed(2)}`,
        });
      });
    }

    return results;
  }
}

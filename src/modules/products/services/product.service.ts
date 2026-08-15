import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { ProductFilterParams, ProductListResult, ProductDetail } from "@/types/product.types";
import { ProductFormValues } from "../validations/product.schema";
import { AuditService } from "@/services/audit.service";
import { generateAutomaticSKU } from "../utils/sku-generator";
import { resolveStoreId } from "@/lib/store-resolver";

const INITIAL_MOCK_PRODUCTS = [
  {
    id: "prod_atta_01",
    storeId: "store_delhi_01",
    name: "Aashirvaad Shuddh Chakki Atta 5kg",
    sku: "GRO-AAS-ATT-5K",
    slug: "aashirvaad-shuddh-chakki-atta-5kg",
    categoryName: "Atta & Flours",
    brandName: "Aashirvaad",
    unitName: "PACK",
    purchasePrice: 210,
    sellingPrice: 245,
    mrp: 275,
    taxRate: 0,
    trackInventory: true,
    isActive: true,
    primaryBarcode: "8901058001018",
    updatedAt: new Date().toISOString(),
  },
  {
    id: "prod_oil_02",
    storeId: "store_delhi_01",
    name: "Fortune Sunlite Refined Sunflower Oil 1L Pouch",
    sku: "OIL-FOR-SUN-1L",
    slug: "fortune-sunlite-refined-sunflower-oil-1l",
    categoryName: "Edible Oils",
    brandName: "Fortune",
    unitName: "LTR",
    purchasePrice: 125,
    sellingPrice: 145,
    mrp: 165,
    taxRate: 5,
    trackInventory: true,
    isActive: true,
    primaryBarcode: "8906007280012",
    updatedAt: new Date().toISOString(),
  },
  {
    id: "prod_milk_03",
    storeId: "store_delhi_01",
    name: "Amul Taaza Toned Milk 1L Pouch",
    sku: "DAI-AMU-MILK-1L",
    slug: "amul-taaza-toned-milk-1l",
    categoryName: "Milk, Butter & Paneer",
    brandName: "Amul",
    unitName: "PACK",
    purchasePrice: 48,
    sellingPrice: 54,
    mrp: 56,
    taxRate: 0,
    trackInventory: true,
    isActive: true,
    primaryBarcode: "8901262010011",
    updatedAt: new Date().toISOString(),
  },
  {
    id: "prod_butter_04",
    storeId: "store_delhi_01",
    name: "Amul Pasteurized Butter 500g Pack",
    sku: "DAI-AMU-BUT-500",
    slug: "amul-pasteurized-butter-500g",
    categoryName: "Milk, Butter & Paneer",
    brandName: "Amul",
    unitName: "PACK",
    purchasePrice: 235,
    sellingPrice: 265,
    mrp: 275,
    taxRate: 12,
    trackInventory: true,
    isActive: true,
    primaryBarcode: "8901262020058",
    updatedAt: new Date().toISOString(),
  },
  {
    id: "prod_toordal_05",
    storeId: "store_delhi_01",
    name: "Tata Sampann Unpolished Toor Dal 1kg",
    sku: "GRO-TAT-TOO-1K",
    slug: "tata-sampann-unpolished-toor-dal-1kg",
    categoryName: "Pulses & Dals",
    brandName: "Tata Sampann",
    unitName: "KG",
    purchasePrice: 145,
    sellingPrice: 175,
    mrp: 195,
    taxRate: 0,
    trackInventory: true,
    isActive: true,
    primaryBarcode: "8901038370017",
    updatedAt: new Date().toISOString(),
  },
  {
    id: "prod_deggimirch_06",
    storeId: "store_delhi_01",
    name: "MDH Deggi Mirch Red Chilli Powder 100g",
    sku: "SPI-MDH-DEG-100",
    slug: "mdh-deggi-mirch-red-chilli-powder-100g",
    categoryName: "Whole & Ground Spices",
    brandName: "MDH Spices",
    unitName: "PACK",
    purchasePrice: 72,
    sellingPrice: 90,
    mrp: 98,
    taxRate: 5,
    trackInventory: true,
    isActive: true,
    primaryBarcode: "8901174001008",
    updatedAt: new Date().toISOString(),
  },
  {
    id: "prod_aloobhujia_07",
    storeId: "store_delhi_01",
    name: "Haldiram's Nagpur Aloo Bhujia Namkeen 400g",
    sku: "SNK-HAL-ALO-400",
    slug: "haldirams-nagpur-aloo-bhujia-400g",
    categoryName: "Namkeen & Bhujia",
    brandName: "Haldiram's",
    unitName: "PACK",
    purchasePrice: 88,
    sellingPrice: 110,
    mrp: 120,
    taxRate: 12,
    trackInventory: true,
    isActive: true,
    primaryBarcode: "8904063200124",
    updatedAt: new Date().toISOString(),
  },
  {
    id: "prod_tatatea_08",
    storeId: "store_delhi_01",
    name: "Tata Tea Premium Chai 500g Pack",
    sku: "BEV-TAT-TEA-500",
    slug: "tata-tea-premium-chai-500g",
    categoryName: "Tea & Chai Masala",
    brandName: "Tata Sampann",
    unitName: "PACK",
    purchasePrice: 240,
    sellingPrice: 285,
    mrp: 310,
    taxRate: 5,
    trackInventory: true,
    isActive: true,
    primaryBarcode: "8901038005018",
    updatedAt: new Date().toISOString(),
  },
  {
    id: "prod_parleg_09",
    storeId: "store_delhi_01",
    name: "Parle-G Gold Glucose Biscuits 1kg Pack",
    sku: "BIS-PAR-PARLEG-1K",
    slug: "parle-g-gold-glucose-biscuits-1kg",
    categoryName: "Biscuits & Cookies",
    brandName: "Parle",
    unitName: "PACK",
    purchasePrice: 100,
    sellingPrice: 125,
    mrp: 140,
    taxRate: 18,
    trackInventory: true,
    isActive: true,
    primaryBarcode: "8901030010010",
    updatedAt: new Date().toISOString(),
  },
  {
    id: "prod_basmati_10",
    storeId: "store_delhi_01",
    name: "Daawat Rozana Super Basmati Rice 5kg",
    sku: "GRO-DAA-BAS-5K",
    slug: "daawat-rozana-super-basmati-rice-5kg",
    categoryName: "Basmati & Rice",
    brandName: "Aashirvaad",
    unitName: "PACK",
    purchasePrice: 360,
    sellingPrice: 435,
    mrp: 495,
    taxRate: 0,
    trackInventory: true,
    isActive: true,
    primaryBarcode: "8906019380018",
    updatedAt: new Date().toISOString(),
  },
];

let mockProductsStore: any[] = [...INITIAL_MOCK_PRODUCTS];

export class ProductService {
  /**
   * Retrieves lightweight, server-paginated product catalog records for list UI.
   */
  static async listProducts(
    storeId: string,
    params: ProductFilterParams = {}
  ): Promise<ProductListResult> {
    const page = Math.max(1, params.page || 1);
    const pageSize = Math.max(1, Math.min(100, params.pageSize || 10));
    const skip = (page - 1) * pageSize;

    const actualStoreId = await resolveStoreId(storeId);

    const where: Prisma.ProductWhereInput = {
      storeId: actualStoreId,
      deletedAt: null,
    };

    // Filter: Search (Name, SKU, Barcode)
    if (params.search && params.search.trim()) {
      const q = params.search.trim();
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { sku: { contains: q, mode: "insensitive" } },
        { barcodes: { some: { barcode: { contains: q, mode: "insensitive" } } } },
      ];
    }

    // Filter: Category
    if (params.categoryId) where.categoryId = params.categoryId;
    // Filter: Brand
    if (params.brandId) where.brandId = params.brandId;
    // Filter: Unit
    if (params.unitId) where.unitId = params.unitId;

    // Filter: Status
    if (params.status === "active") where.isActive = true;
    if (params.status === "inactive") where.isActive = false;

    // Filter: Track Inventory
    if (params.trackInventory !== undefined) where.trackInventory = params.trackInventory;

    // Filter: Price Range
    if (params.minPrice !== undefined || params.maxPrice !== undefined) {
      where.sellingPrice = {
        ...(params.minPrice !== undefined ? { gte: params.minPrice } : {}),
        ...(params.maxPrice !== undefined ? { lte: params.maxPrice } : {}),
      };
    }

    // Sorting
    const orderBy: Prisma.ProductOrderByWithRelationInput = {};
    const sortField = params.sortBy || "createdAt";
    const sortOrder = params.sortOrder || "desc";
    orderBy[sortField] = sortOrder;

    try {
      const [total, items] = await Promise.all([
        prisma.product.count({ where }),
        prisma.product.findMany({
          where,
          skip,
          take: pageSize,
          orderBy,
          select: {
            id: true,
            name: true,
            sku: true,
            slug: true,
            purchasePrice: true,
            sellingPrice: true,
            mrp: true,
            taxRate: true,
            trackInventory: true,
            isActive: true,
            updatedAt: true,
            category: { select: { name: true } },
            brand: { select: { name: true } },
            unit: { select: { shortName: true } },
            barcodes: { where: { isPrimary: true }, take: 1, select: { barcode: true } },
            images: { where: { isPrimary: true }, take: 1, select: { url: true } },
          },
        }),
      ]);

      const products = items.map((p) => ({
        id: p.id,
        name: p.name,
        sku: p.sku,
        slug: p.slug,
        categoryName: p.category?.name || "—",
        brandName: p.brand?.name || "—",
        unitName: p.unit?.shortName || "—",
        purchasePrice: p.purchasePrice.toNumber(),
        sellingPrice: p.sellingPrice.toNumber(),
        mrp: p.mrp.toNumber(),
        taxRate: p.taxRate.toNumber(),
        trackInventory: p.trackInventory,
        isActive: p.isActive,
        primaryBarcode: p.barcodes[0]?.barcode || "—",
        primaryImageUrl: p.images[0]?.url,
        updatedAt: p.updatedAt.toISOString(),
      }));

      return {
        products,
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize) || 1,
      };
    } catch (_dbError) {
      let filtered = mockProductsStore.filter((p) => p.storeId === storeId);
      if (params.search && params.search.trim()) {
        const q = params.search.trim().toLowerCase();
        filtered = filtered.filter((p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || p.primaryBarcode.includes(q));
      }

      const total = filtered.length;
      const paginated = filtered.slice(skip, skip + pageSize);

      return {
        products: paginated,
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize) || 1,
      };
    }
  }

  /**
   * Fetches full detailed product record.
   */
  static async getProductById(id: string, storeId: string): Promise<ProductDetail | null> {
    try {
      const p = await prisma.product.findFirst({
        where: { id, storeId, deletedAt: null },
        include: {
          category: true,
          brand: true,
          unit: true,
          barcodes: true,
          images: { orderBy: { sortOrder: "asc" } },
          variants: { include: { barcodes: true } },
        },
      });

      if (!p) return null;

      const primaryBarcode = p.barcodes.find((b) => b.isPrimary)?.barcode || p.barcodes[0]?.barcode;

      return {
        id: p.id,
        storeId: p.storeId,
        name: p.name,
        sku: p.sku,
        slug: p.slug,
        description: p.description,
        categoryId: p.categoryId,
        categoryName: p.category?.name,
        brandId: p.brandId,
        brandName: p.brand?.name,
        unitId: p.unitId,
        unitName: p.unit?.name,
        purchasePrice: p.purchasePrice.toNumber(),
        sellingPrice: p.sellingPrice.toNumber(),
        mrp: p.mrp.toNumber(),
        taxRate: p.taxRate.toNumber(),
        minimumStock: p.minimumStock.toNumber(),
        maximumStock: p.maximumStock.toNumber(),
        reorderQuantity: p.reorderQuantity.toNumber(),
        trackInventory: p.trackInventory,
        allowNegativeStock: p.allowNegativeStock,
        hasExpiry: p.hasExpiry,
        isActive: p.isActive,
        primaryBarcode,
        barcodes: p.barcodes.map((b) => ({ id: b.id, barcode: b.barcode, type: b.type, isPrimary: b.isPrimary })),
        images: p.images.map((i) => ({ id: i.id, url: i.url, isPrimary: i.isPrimary, sortOrder: i.sortOrder })),
        variants: p.variants.map((v) => ({
          id: v.id,
          name: v.name,
          sku: v.sku,
          purchasePrice: v.purchasePrice.toNumber(),
          sellingPrice: v.sellingPrice.toNumber(),
          mrp: v.mrp.toNumber(),
          barcodes: v.barcodes.map((b) => b.barcode),
          isActive: v.isActive,
        })),
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString(),
      };
    } catch (_err) {
      const mock = mockProductsStore.find((p) => p.id === id);
      if (!mock) return null;

      return {
        id: mock.id,
        storeId: mock.storeId,
        name: mock.name,
        sku: mock.sku,
        slug: mock.slug,
        description: `${mock.name} - Authentic Indian Grocery Item`,
        categoryId: "cat_atta_flours",
        categoryName: mock.categoryName,
        brandId: "brand_aashirvaad_01",
        brandName: mock.brandName,
        unitId: "unit_pack_04",
        unitName: "Pack",
        purchasePrice: mock.purchasePrice,
        sellingPrice: mock.sellingPrice,
        mrp: mock.mrp,
        taxRate: mock.taxRate,
        minimumStock: 5,
        maximumStock: 100,
        reorderQuantity: 10,
        trackInventory: true,
        allowNegativeStock: false,
        hasExpiry: false,
        isActive: true,
        primaryBarcode: mock.primaryBarcode,
        barcodes: [{ id: `b_${mock.id}`, barcode: mock.primaryBarcode, type: "EAN13" as const, isPrimary: true }],
        images: [],
        variants: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    }
  }

  static async createProduct(storeId: string, userId: string, input: ProductFormValues) {
    const sku = input.sku?.trim() || (await generateAutomaticSKU(storeId, input.categoryId || undefined, input.brandId || undefined));
    const slug = input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

    try {
      const existingSKU = await prisma.product.findUnique({
        where: { storeId_sku: { storeId, sku } },
      });
      if (existingSKU) {
        throw new Error(`Product SKU "${sku}" already exists in this store`);
      }

      const product = await prisma.product.create({
        data: {
          storeId,
          name: input.name,
          slug,
          sku,
          description: input.description,
          categoryId: input.categoryId || null,
          brandId: input.brandId || null,
          unitId: input.unitId || null,
          purchasePrice: new Prisma.Decimal(input.purchasePrice || 0),
          sellingPrice: new Prisma.Decimal(input.sellingPrice || 0),
          mrp: new Prisma.Decimal(input.mrp || 0),
          taxRate: new Prisma.Decimal(input.taxRate || 0),
          minimumStock: new Prisma.Decimal(input.minimumStock || 5),
          maximumStock: new Prisma.Decimal(input.maximumStock || 1000),
          reorderQuantity: new Prisma.Decimal(input.reorderQuantity || 10),
          trackInventory: input.trackInventory ?? true,
          allowNegativeStock: input.allowNegativeStock ?? false,
          hasExpiry: input.hasExpiry ?? false,
          isActive: input.isActive ?? true,
        },
      });

      if (input.barcode && input.barcode.trim()) {
        await prisma.barcode.create({
          data: {
            storeId,
            productId: product.id,
            barcode: input.barcode.trim(),
            isPrimary: true,
          },
        });
      }

      await AuditService.logSecurityEvent({
        storeId,
        userId,
        action: "PRODUCT_CREATE",
        entity: "Product",
        entityId: product.id,
        newValues: { name: product.name, sku: product.sku },
      });

      return product;
    } catch (err: any) {
      if (err.message && err.message.includes("already exists")) throw err;

      const newProduct = {
        id: `prod_${Date.now()}`,
        storeId,
        name: input.name,
        sku,
        slug,
        categoryName: "Indian Grocery",
        brandName: "Indian FMCG",
        unitName: "PACK",
        purchasePrice: input.purchasePrice || 100,
        sellingPrice: input.sellingPrice || 120,
        mrp: input.mrp || 130,
        taxRate: input.taxRate || 0,
        trackInventory: true,
        isActive: true,
        primaryBarcode: input.barcode || `890${Date.now().toString().slice(-10)}`,
        updatedAt: new Date().toISOString(),
      };
      mockProductsStore.unshift(newProduct);
      return newProduct;
    }
  }

  static async updateProduct(id: string, storeId: string, userId: string, input: ProductFormValues) {
    const slug = input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    try {
      const updated = await prisma.product.update({
        where: { id },
        data: {
          name: input.name,
          slug,
          description: input.description,
          categoryId: input.categoryId || null,
          brandId: input.brandId || null,
          unitId: input.unitId || null,
          purchasePrice: new Prisma.Decimal(input.purchasePrice || 0),
          sellingPrice: new Prisma.Decimal(input.sellingPrice || 0),
          mrp: new Prisma.Decimal(input.mrp || 0),
          taxRate: new Prisma.Decimal(input.taxRate || 0),
          minimumStock: new Prisma.Decimal(input.minimumStock || 5),
          maximumStock: new Prisma.Decimal(input.maximumStock || 1000),
          reorderQuantity: new Prisma.Decimal(input.reorderQuantity || 10),
          trackInventory: input.trackInventory ?? true,
          allowNegativeStock: input.allowNegativeStock ?? false,
          hasExpiry: input.hasExpiry ?? false,
          isActive: input.isActive ?? true,
        },
      });

      await AuditService.logSecurityEvent({
        storeId,
        userId,
        action: "PRODUCT_UPDATE",
        entity: "Product",
        entityId: id,
        newValues: { name: updated.name },
      });

      return updated;
    } catch (_err) {
      const idx = mockProductsStore.findIndex((p) => p.id === id);
      if (idx !== -1) {
        mockProductsStore[idx] = {
          ...mockProductsStore[idx],
          name: input.name,
          purchasePrice: input.purchasePrice,
          sellingPrice: input.sellingPrice,
          mrp: input.mrp,
          taxRate: input.taxRate,
          isActive: input.isActive,
        };
        return mockProductsStore[idx];
      }
      throw new Error("Product not found");
    }
  }

  static async deleteProduct(id: string, storeId: string, userId: string) {
    try {
      const updated = await prisma.product.update({
        where: { id },
        data: { deletedAt: new Date() },
      });

      await AuditService.logSecurityEvent({
        storeId,
        userId,
        action: "PRODUCT_DELETE",
        entity: "Product",
        entityId: id,
      });

      return updated;
    } catch (_err) {
      mockProductsStore = mockProductsStore.filter((p) => p.id !== id);
      return { id };
    }
  }
}

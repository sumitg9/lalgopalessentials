import { prisma } from "@/lib/prisma";
import {
  CustomerCatalogFilterParams,
  CustomerCatalogProductDto,
  CustomerCatalogResult,
  StockAvailabilityStatus,
} from "@/types/portal.types";
import { resolveStoreId } from "@/lib/store-resolver";

export class CustomerCatalogService {
  /**
   * High performance, paginated customer product catalog query with full text search,
   * category/brand facets, price filtering, on-sale detection, and stock abstraction.
   */
  static async listProducts(params: CustomerCatalogFilterParams): Promise<CustomerCatalogResult> {
    const storeId = await resolveStoreId(params.storeId || "cmsu2u68y0000r6yo5x12tu79");
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(50, Math.max(1, params.limit || 16));
    const skip = (page - 1) * limit;

    // 1. Build Prisma Where Clause
    const where: any = {
      storeId,
      isActive: true,
      deletedAt: null,
    };

    // Text Search
    if (params.search && params.search.trim().length > 0) {
      const q = params.search.trim();
      where.OR = [
        { name: { contains: q } },
        { description: { contains: q } },
        { sku: { contains: q } },
        { category: { name: { contains: q } } },
        { brand: { name: { contains: q } } },
        { barcodes: { some: { barcode: { contains: q } } } },
      ];
    }

    // Category Filter
    if (params.categoryId) {
      where.categoryId = params.categoryId;
    }

    // Brand Filter
    if (params.brandId) {
      where.brandId = params.brandId;
    }

    // Price Range Filter
    if (params.minPrice !== undefined || params.maxPrice !== undefined) {
      where.sellingPrice = {};
      if (params.minPrice !== undefined) where.sellingPrice.gte = params.minPrice;
      if (params.maxPrice !== undefined) where.sellingPrice.lte = params.maxPrice;
    }

    // 2. Build Sort Order
    let orderBy: any = { createdAt: "desc" };
    if (params.sortBy === "price_asc") {
      orderBy = { sellingPrice: "asc" };
    } else if (params.sortBy === "price_desc") {
      orderBy = { sellingPrice: "desc" };
    } else if (params.sortBy === "newest") {
      orderBy = { createdAt: "desc" };
    } else if (params.sortBy === "featured") {
      orderBy = { updatedAt: "desc" };
    }

    // 3. Fetch Products & Total Count
    const [totalCount, rawProducts, allCategories, allBrands] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        include: {
          category: true,
          brand: true,
          unit: true,
          images: { orderBy: { sortOrder: "asc" } },
          variants: {
            where: { isActive: true },
            include: { inventory: { where: { storeId } } },
          },
          inventory: {
            where: { storeId, variantId: null },
          },
        },
        orderBy,
        skip,
        take: limit,
      }),
      // Facets
      prisma.category.findMany({
        where: { storeId, isActive: true },
        include: { _count: { select: { products: { where: { isActive: true, deletedAt: null } } } } },
        orderBy: { name: "asc" },
      }),
      prisma.brand.findMany({
        where: { storeId, isActive: true },
        include: { _count: { select: { products: { where: { isActive: true, deletedAt: null } } } } },
        orderBy: { name: "asc" },
      }),
    ]);

    // 4. Map & Transform into Customer DTOs (Abstacting stock counts)
    let productDtos: CustomerCatalogProductDto[] = rawProducts.map((p: any) => {
      const sellingPrice = Number(p.sellingPrice);
      const mrp = Number(p.mrp);
      const discountPercentage = mrp > sellingPrice ? Math.round(((mrp - sellingPrice) / mrp) * 100) : 0;
      const hasDiscount = discountPercentage > 0;

      // Stock computation
      const totalQty = p.inventory.reduce((sum: number, inv: any) => sum + Number(inv.quantity), 0);
      let availability: StockAvailabilityStatus = "OUT_OF_STOCK";
      let isAvailable = false;

      if (totalQty > 5 || p.allowNegativeStock) {
        availability = "IN_STOCK";
        isAvailable = true;
      } else if (totalQty > 0) {
        availability = "LOW_STOCK";
        isAvailable = true;
      }

      // Variant Mapping
      const variants = p.variants.map((v: any) => {
        const vSellingPrice = Number(v.sellingPrice);
        const vMrp = Number(v.mrp);
        const vDiscountPercentage = vMrp > vSellingPrice ? Math.round(((vMrp - vSellingPrice) / vMrp) * 100) : 0;
        const vQty = v.inventory.reduce((sum: number, inv: any) => sum + Number(inv.quantity), 0);
        let vAvailability: StockAvailabilityStatus = "OUT_OF_STOCK";
        let vIsAvailable = false;

        if (vQty > 5 || p.allowNegativeStock) {
          vAvailability = "IN_STOCK";
          vIsAvailable = true;
        } else if (vQty > 0) {
          vAvailability = "LOW_STOCK";
          vIsAvailable = true;
        }

        return {
          id: v.id,
          name: v.name,
          sku: v.sku,
          sellingPrice: vSellingPrice,
          mrp: vMrp,
          discountPercentage: vDiscountPercentage,
          availability: vAvailability,
          isAvailable: vIsAvailable,
        };
      });

      const primaryImg = p.images.find((img: any) => img.isPrimary)?.url || p.images[0]?.url || null;
      const allImgs = p.images.map((img: any) => img.url);

      return {
        id: p.id,
        storeId: p.storeId,
        name: p.name,
        slug: p.slug,
        sku: p.sku,
        description: p.description,
        sellingPrice,
        mrp,
        discountPercentage,
        hasDiscount,
        unitName: p.unit?.name || "Unit",
        category: p.category ? { id: p.category.id, name: p.category.name, slug: p.category.slug } : null,
        brand: p.brand ? { id: p.brand.id, name: p.brand.name, slug: p.brand.slug } : null,
        primaryImage: primaryImg,
        images: allImgs,
        availability,
        isAvailable,
        hasVariants: variants.length > 0,
        variants,
      };
    });

    // In-Stock Only filter post-processing if requested
    if (params.inStockOnly) {
      productDtos = productDtos.filter((p) => p.isAvailable);
    }

    // On-Sale Only filter post-processing if requested
    if (params.onSaleOnly) {
      productDtos = productDtos.filter((p) => p.hasDiscount);
    }

    return {
      products: productDtos,
      total: totalCount,
      page,
      limit,
      totalPages: Math.ceil(totalCount / limit) || 1,
      facets: {
        categories: allCategories.map((c: any) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          productCount: c._count.products,
        })),
        brands: allBrands.map((b: any) => ({
          id: b.id,
          name: b.name,
          slug: b.slug,
          productCount: b._count.products,
        })),
        priceRange: {
          min: 0,
          max: 10000,
        },
      },
    };
  }

  /**
   * Fetches single product details for product modal/details page.
   */
  static async getProductBySlugOrId(identifier: string, storeId?: string): Promise<CustomerCatalogProductDto | null> {
    const actualStoreId = await resolveStoreId(storeId || "cmsu2u68y0000r6yo5x12tu79");

    const p: any = await prisma.product.findFirst({
      where: {
        storeId: actualStoreId,
        isActive: true,
        deletedAt: null,
        OR: [{ id: identifier }, { slug: identifier }, { sku: identifier }],
      },
      include: {
        category: true,
        brand: true,
        unit: true,
        images: { orderBy: { sortOrder: "asc" } },
        variants: {
          where: { isActive: true },
          include: { inventory: { where: { storeId: actualStoreId } } },
        },
        inventory: {
          where: { storeId: actualStoreId, variantId: null },
        },
      },
    });

    if (!p) return null;

    const sellingPrice = Number(p.sellingPrice);
    const mrp = Number(p.mrp);
    const discountPercentage = mrp > sellingPrice ? Math.round(((mrp - sellingPrice) / mrp) * 100) : 0;
    const hasDiscount = discountPercentage > 0;

    const totalQty = p.inventory.reduce((sum: number, inv: any) => sum + Number(inv.quantity), 0);
    let availability: StockAvailabilityStatus = "OUT_OF_STOCK";
    let isAvailable = false;

    if (totalQty > 5 || p.allowNegativeStock) {
      availability = "IN_STOCK";
      isAvailable = true;
    } else if (totalQty > 0) {
      availability = "LOW_STOCK";
      isAvailable = true;
    }

    const variants = p.variants.map((v: any) => {
      const vSellingPrice = Number(v.sellingPrice);
      const vMrp = Number(v.mrp);
      const vDiscountPercentage = vMrp > vSellingPrice ? Math.round(((vMrp - vSellingPrice) / vMrp) * 100) : 0;
      const vQty = v.inventory.reduce((sum: number, inv: any) => sum + Number(inv.quantity), 0);
      let vAvailability: StockAvailabilityStatus = "OUT_OF_STOCK";
      let vIsAvailable = false;

      if (vQty > 5 || p.allowNegativeStock) {
        vAvailability = "IN_STOCK";
        vIsAvailable = true;
      } else if (vQty > 0) {
        vAvailability = "LOW_STOCK";
        vIsAvailable = true;
      }

      return {
        id: v.id,
        name: v.name,
        sku: v.sku,
        sellingPrice: vSellingPrice,
        mrp: vMrp,
        discountPercentage: vDiscountPercentage,
        availability: vAvailability,
        isAvailable: vIsAvailable,
      };
    });

    const primaryImg = p.images.find((img: any) => img.isPrimary)?.url || p.images[0]?.url || null;
    const allImgs = p.images.map((img: any) => img.url);

    return {
      id: p.id,
      storeId: p.storeId,
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      description: p.description,
      sellingPrice,
      mrp,
      discountPercentage,
      hasDiscount,
      unitName: p.unit?.name || "Unit",
      category: p.category ? { id: p.category.id, name: p.category.name, slug: p.category.slug } : null,
      brand: p.brand ? { id: p.brand.id, name: p.brand.name, slug: p.brand.slug } : null,
      primaryImage: primaryImg,
      images: allImgs,
      availability,
      isAvailable,
      hasVariants: variants.length > 0,
      variants,
    };
  }

  /**
   * Fetches 4 related products from the same category or brand, excluding the current item.
   */
  static async getRelatedProducts(
    productId: string,
    categoryId?: string | null,
    brandId?: string | null,
    storeId?: string,
    limit: number = 4
  ): Promise<CustomerCatalogProductDto[]> {
    const actualStoreId = await resolveStoreId(storeId || "cmsu2u68y0000r6yo5x12tu79");

    const where: any = {
      storeId: actualStoreId,
      isActive: true,
      deletedAt: null,
      id: { not: productId },
    };

    if (categoryId) {
      where.categoryId = categoryId;
    } else if (brandId) {
      where.brandId = brandId;
    }

    const rawProducts: any = await prisma.product.findMany({
      where,
      include: {
        category: true,
        brand: true,
        unit: true,
        images: { orderBy: { sortOrder: "asc" } },
        variants: {
          where: { isActive: true },
          include: { inventory: { where: { storeId: actualStoreId } } },
        },
        inventory: {
          where: { storeId: actualStoreId, variantId: null },
        },
      },
      take: limit,
      orderBy: { updatedAt: "desc" },
    });

    return rawProducts.map((p: any) => {
      const sellingPrice = Number(p.sellingPrice);
      const mrp = Number(p.mrp);
      const discountPercentage = mrp > sellingPrice ? Math.round(((mrp - sellingPrice) / mrp) * 100) : 0;
      const hasDiscount = discountPercentage > 0;

      const totalQty = p.inventory.reduce((sum: number, inv: any) => sum + Number(inv.quantity), 0);
      let availability: StockAvailabilityStatus = "OUT_OF_STOCK";
      let isAvailable = false;

      if (totalQty > 5 || p.allowNegativeStock) {
        availability = "IN_STOCK";
        isAvailable = true;
      } else if (totalQty > 0) {
        availability = "LOW_STOCK";
        isAvailable = true;
      }

      const primaryImg = p.images.find((img: any) => img.isPrimary)?.url || p.images[0]?.url || null;

      return {
        id: p.id,
        storeId: p.storeId,
        name: p.name,
        slug: p.slug,
        sku: p.sku,
        description: p.description,
        sellingPrice,
        mrp,
        discountPercentage,
        hasDiscount,
        unitName: p.unit?.name || "Unit",
        category: p.category ? { id: p.category.id, name: p.category.name, slug: p.category.slug } : null,
        brand: p.brand ? { id: p.brand.id, name: p.brand.name, slug: p.brand.slug } : null,
        primaryImage: primaryImg,
        images: p.images.map((img: any) => img.url),
        availability,
        isAvailable,
        hasVariants: p.variants.length > 0,
        variants: [],
      };
    });
  }
}


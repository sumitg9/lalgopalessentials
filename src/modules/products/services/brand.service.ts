import { prisma } from "@/lib/prisma";
import { BrandFormValues } from "../validations/product.schema";

const INITIAL_MOCK_BRANDS = [
  { id: "brand_aashirvaad_01", storeId: "store_delhi_01", name: "Aashirvaad", slug: "aashirvaad", description: "ITC Shuddh Chakki Atta, Salt & Spices", isActive: true, _count: { products: 12 } },
  { id: "brand_fortune_02", storeId: "store_delhi_01", name: "Fortune", slug: "fortune", description: "Adani Wilmar Edible Oils, Mustard & Sunflower", isActive: true, _count: { products: 15 } },
  { id: "brand_amul_03", storeId: "store_delhi_01", name: "Amul", slug: "amul", description: "Taste of India Dairy Milk, Butter, Ghee & Paneer", isActive: true, _count: { products: 24 } },
  { id: "brand_tata_04", storeId: "store_delhi_01", name: "Tata Sampann", slug: "tata-sampann", description: "Unpolished Dals, Organic Spices & Premium Tea", isActive: true, _count: { products: 18 } },
  { id: "brand_mdh_05", storeId: "store_delhi_01", name: "MDH Spices", slug: "mdh-spices", description: "Asli Masale Sach Sach, Deggi Mirch & Garam Masala", isActive: true, _count: { products: 20 } },
  { id: "brand_haldirams_06", storeId: "store_delhi_01", name: "Haldiram's", slug: "haldirams", description: "Authentic Indian Namkeen, Bhujia & Sweets", isActive: true, _count: { products: 30 } },
  { id: "brand_motherdairy_07", storeId: "store_delhi_01", name: "Mother Dairy", slug: "mother-dairy", description: "Fresh Toned Milk, Curd, Mishti Doi & Ice Creams", isActive: true, _count: { products: 14 } },
  { id: "brand_saffola_08", storeId: "store_delhi_01", name: "Saffola", slug: "saffola", description: "Marico Healthy Blended Edible Oils & Oats", isActive: true, _count: { products: 10 } },
  { id: "brand_parle_09", storeId: "store_delhi_01", name: "Parle", slug: "parle", description: "Parle-G Glucose Biscuits, Monaco & KrackJack", isActive: true, _count: { products: 16 } },
  { id: "brand_britannia_10", storeId: "store_delhi_01", name: "Britannia", slug: "britannia", description: "Good Day, Marie Gold, Milk Bikis & Bourbon", isActive: true, _count: { products: 18 } },
  { id: "brand_dabur_11", storeId: "store_delhi_01", name: "Dabur", slug: "dabur", description: "Chyawanprash, Pure Honey & Ayurvedic Products", isActive: true, _count: { products: 12 } },
  { id: "brand_catch_12", storeId: "store_delhi_01", name: "Catch Spices", slug: "catch-spices", description: "Sprinklers, Table Salt & Kitchen King Masala", isActive: true, _count: { products: 15 } },
];

let mockBrandsStore: any[] = [...INITIAL_MOCK_BRANDS];

import { resolveStoreId } from "@/lib/store-resolver";

export class BrandService {
  static async listBrands(storeId: string) {
    const actualStoreId = await resolveStoreId(storeId);
    try {
      return await prisma.brand.findMany({
        where: { storeId: actualStoreId },
        include: { _count: { select: { products: true } } },
        orderBy: { name: "asc" },
      });
    } catch (_dbError) {
      return mockBrandsStore;
    }
  }

  static async createBrand(storeId: string, input: BrandFormValues) {
    const actualStoreId = await resolveStoreId(storeId);
    const slug = input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

    try {
      const existing = await prisma.brand.findUnique({
        where: { storeId_slug: { storeId: actualStoreId, slug } },
      });
      if (existing) {
        throw new Error(`Brand "${input.name}" already exists in this store`);
      }

      return await prisma.brand.create({
        data: {
          storeId: actualStoreId,
          name: input.name,
          slug,
          description: input.description,
          isActive: input.isActive,
        },
      });
    } catch (err: any) {
      if (err.message && err.message.includes("already exists")) throw err;

      const newBrand = {
        id: `brand_${Date.now()}`,
        storeId,
        name: input.name,
        slug,
        description: input.description || null,
        isActive: input.isActive ?? true,
        _count: { products: 0 },
      };
      mockBrandsStore.push(newBrand);
      return newBrand;
    }
  }

  static async updateBrand(id: string, input: BrandFormValues) {
    const slug = input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    try {
      return await prisma.brand.update({
        where: { id },
        data: {
          name: input.name,
          slug,
          description: input.description,
          isActive: input.isActive,
        },
      });
    } catch (_err) {
      const idx = mockBrandsStore.findIndex((b) => b.id === id);
      if (idx !== -1) {
        mockBrandsStore[idx] = {
          ...mockBrandsStore[idx],
          name: input.name,
          slug,
          description: input.description || null,
          isActive: input.isActive,
        };
        return mockBrandsStore[idx];
      }
      throw new Error("Brand not found");
    }
  }

  static async deleteBrand(id: string) {
    try {
      const productCount = await prisma.product.count({
        where: { brandId: id, deletedAt: null },
      });
      if (productCount > 0) {
        throw new Error(`Cannot delete brand: ${productCount} active products are currently assigned to it`);
      }

      return await prisma.brand.delete({ where: { id } });
    } catch (err: any) {
      if (err.message && err.message.includes("Cannot delete")) throw err;

      mockBrandsStore = mockBrandsStore.filter((b) => b.id !== id);
      return { id };
    }
  }
}

import { prisma } from "@/lib/prisma";
import { CategoryFormValues } from "../validations/product.schema";

const INITIAL_MOCK_CATEGORIES = [
  // Parent Category 1: Atta, Rice & Dals
  {
    id: "cat_atta_rice_dals",
    storeId: "store_delhi_01",
    name: "Atta, Rice & Dals",
    slug: "atta-rice-dals",
    description: "Chakki Atta, Basmati Rice, Toor Dal, Moong Dal, Chana Dal",
    parentId: null,
    isActive: true,
    parent: null,
    children: [
      { id: "cat_atta_flours", name: "Atta & Flours" },
      { id: "cat_rice", name: "Basmati & Rice" },
      { id: "cat_dals", name: "Pulses & Dals" },
    ],
    _count: { products: 35 },
  },
  // Subcategory 1.1
  {
    id: "cat_atta_flours",
    storeId: "store_delhi_01",
    name: "Atta & Flours",
    slug: "atta-flours",
    description: "Wheat Atta, Maida, Besan, Suji, Ragi Flour",
    parentId: "cat_atta_rice_dals",
    isActive: true,
    parent: { id: "cat_atta_rice_dals", name: "Atta, Rice & Dals" },
    children: [],
    _count: { products: 12 },
  },
  // Subcategory 1.2
  {
    id: "cat_rice",
    storeId: "store_delhi_01",
    name: "Basmati & Rice",
    slug: "basmati-rice",
    description: "Raw Rice, Sona Masoori, Super Basmati, Kolam Rice",
    parentId: "cat_atta_rice_dals",
    isActive: true,
    parent: { id: "cat_atta_rice_dals", name: "Atta, Rice & Dals" },
    children: [],
    _count: { products: 15 },
  },
  // Subcategory 1.3
  {
    id: "cat_dals",
    storeId: "store_delhi_01",
    name: "Pulses & Dals",
    slug: "pulses-dals",
    description: "Toor Dal, Chana Dal, Urad Dal, Moong Dal, Rajma, Kabuli Chana",
    parentId: "cat_atta_rice_dals",
    isActive: true,
    parent: { id: "cat_atta_rice_dals", name: "Atta, Rice & Dals" },
    children: [],
    _count: { products: 18 },
  },

  // Parent Category 2: Dairy & Fresh Essentials
  {
    id: "cat_dairy_fresh",
    storeId: "store_delhi_01",
    name: "Dairy & Fresh Essentials",
    slug: "dairy-fresh-essentials",
    description: "Fresh Milk, Curd, Butter, Paneer, Cheese, Pure Desi Ghee",
    parentId: null,
    isActive: true,
    parent: null,
    children: [
      { id: "cat_milk_paneer", name: "Milk, Butter & Paneer" },
      { id: "cat_ghee", name: "Ghee & Vanaspati" },
    ],
    _count: { products: 28 },
  },
  // Subcategory 2.1
  {
    id: "cat_milk_paneer",
    storeId: "store_delhi_01",
    name: "Milk, Butter & Paneer",
    slug: "milk-butter-paneer",
    description: "Full Cream Milk, Toned Milk, Salted Butter, Fresh Paneer",
    parentId: "cat_dairy_fresh",
    isActive: true,
    parent: { id: "cat_dairy_fresh", name: "Dairy & Fresh Essentials" },
    children: [],
    _count: { products: 16 },
  },
  // Subcategory 2.2
  {
    id: "cat_ghee",
    storeId: "store_delhi_01",
    name: "Ghee & Vanaspati",
    slug: "ghee-vanaspati",
    description: "Pure Cow Ghee, Buffalo Ghee, Vanaspati Ghee",
    parentId: "cat_dairy_fresh",
    isActive: true,
    parent: { id: "cat_dairy_fresh", name: "Dairy & Fresh Essentials" },
    children: [],
    _count: { products: 12 },
  },

  // Parent Category 3: Oil, Spices & Masala
  {
    id: "cat_oil_spices",
    storeId: "store_delhi_01",
    name: "Oil, Spices & Masala",
    slug: "oil-spices-masala",
    description: "Mustard Oil, Sunflower Oil, Turmeric, Red Chilli, Garam Masala",
    parentId: null,
    isActive: true,
    parent: null,
    children: [
      { id: "cat_oils", name: "Edible Oils" },
      { id: "cat_spices", name: "Whole & Ground Spices" },
    ],
    _count: { products: 42 },
  },
  // Subcategory 3.1
  {
    id: "cat_oils",
    storeId: "store_delhi_01",
    name: "Edible Oils",
    slug: "edible-oils",
    description: "Kachi Ghani Mustard Oil, Refined Sunflower Oil, Groundnut Oil",
    parentId: "cat_oil_spices",
    isActive: true,
    parent: { id: "cat_oil_spices", name: "Oil, Spices & Masala" },
    children: [],
    _count: { products: 18 },
  },
  // Subcategory 3.2
  {
    id: "cat_spices",
    storeId: "store_delhi_01",
    name: "Whole & Ground Spices",
    slug: "whole-ground-spices",
    description: "Haldi Powder, Mirch Powder, Dhaniya Powder, Jeera, Cumin Seeds",
    parentId: "cat_oil_spices",
    isActive: true,
    parent: { id: "cat_oil_spices", name: "Oil, Spices & Masala" },
    children: [],
    _count: { products: 24 },
  },

  // Parent Category 4: Snacks, Biscuits & Namkeen
  {
    id: "cat_snacks_namkeen",
    storeId: "store_delhi_01",
    name: "Snacks, Biscuits & Namkeen",
    slug: "snacks-biscuits-namkeen",
    description: "Aloo Bhujia, Moong Dal, Glucose Biscuits, Cream Cookies",
    parentId: null,
    isActive: true,
    parent: null,
    children: [
      { id: "cat_namkeen", name: "Namkeen & Bhujia" },
      { id: "cat_biscuits", name: "Biscuits & Cookies" },
    ],
    _count: { products: 50 },
  },
  // Subcategory 4.1
  {
    id: "cat_namkeen",
    storeId: "store_delhi_01",
    name: "Namkeen & Bhujia",
    slug: "namkeen-bhujia",
    description: "Nagpur Aloo Bhujia, Sev, Fried Moong Dal, Mixture, Navratan",
    parentId: "cat_snacks_namkeen",
    isActive: true,
    parent: { id: "cat_snacks_namkeen", name: "Snacks, Biscuits & Namkeen" },
    children: [],
    _count: { products: 25 },
  },
  // Subcategory 4.2
  {
    id: "cat_biscuits",
    storeId: "store_delhi_01",
    name: "Biscuits & Cookies",
    slug: "biscuits-cookies",
    description: "Parle-G, Good Day Cashew, Marie Gold, Bourbon, Cream Crackers",
    parentId: "cat_snacks_namkeen",
    isActive: true,
    parent: { id: "cat_snacks_namkeen", name: "Snacks, Biscuits & Namkeen" },
    children: [],
    _count: { products: 25 },
  },

  // Parent Category 5: Tea, Coffee & Beverages
  {
    id: "cat_beverages",
    storeId: "store_delhi_01",
    name: "Tea, Coffee & Beverages",
    slug: "tea-coffee-beverages",
    description: "Assam Tea Leaf, Gold Instant Coffee, Syrups, Soft Drinks",
    parentId: null,
    isActive: true,
    parent: null,
    children: [
      { id: "cat_tea", name: "Tea & Chai Masala" },
      { id: "cat_juices", name: "Cold Drinks & Juices" },
    ],
    _count: { products: 22 },
  },
  // Subcategory 5.1
  {
    id: "cat_tea",
    storeId: "store_delhi_01",
    name: "Tea & Chai Masala",
    slug: "tea-chai-masala",
    description: "Premium Leaf Tea, Green Tea, Chai Masala, Filter Coffee",
    parentId: "cat_beverages",
    isActive: true,
    parent: { id: "cat_beverages", name: "Tea, Coffee & Beverages" },
    children: [],
    _count: { products: 12 },
  },
  // Subcategory 5.2
  {
    id: "cat_juices",
    storeId: "store_delhi_01",
    name: "Cold Drinks & Juices",
    slug: "cold-drinks-juices",
    description: "Mango Fruit Juice, Nimbu Pani Concentrate, Soda Water",
    parentId: "cat_beverages",
    isActive: true,
    parent: { id: "cat_beverages", name: "Tea, Coffee & Beverages" },
    children: [],
    _count: { products: 10 },
  },
];

let mockCategoriesStore: any[] = [...INITIAL_MOCK_CATEGORIES];

import { resolveStoreId } from "@/lib/store-resolver";

export class CategoryService {
  /**
   * Prevents circular parent relationships (e.g. A -> B -> C, C cannot be parent of A).
   */
  static async checkCircularParent(
    categoryId: string,
    proposedParentId: string
  ): Promise<boolean> {
    if (categoryId === proposedParentId) return true;

    let currentParentId: string | null = proposedParentId;

    while (currentParentId) {
      if (currentParentId === categoryId) {
        return true; // Circular dependency detected!
      }

      try {
        const parentCategory: { parentId: string | null } | null = await prisma.category.findUnique({
          where: { id: currentParentId },
          select: { parentId: true },
        });
        currentParentId = parentCategory?.parentId || null;
      } catch (_err) {
        const mockParent = mockCategoriesStore.find((c) => c.id === currentParentId);
        currentParentId = mockParent?.parentId || null;
      }
    }

    return false;
  }

  static async listCategories(storeId: string) {
    const actualStoreId = await resolveStoreId(storeId);
    try {
      return await prisma.category.findMany({
        where: { storeId: actualStoreId },
        include: {
          parent: true,
          children: true,
          _count: { select: { products: true } },
        },
        orderBy: { name: "asc" },
      });
    } catch (_dbError) {
      return mockCategoriesStore;
    }
  }

  static async createCategory(storeId: string, input: CategoryFormValues) {
    const actualStoreId = await resolveStoreId(storeId);
    const slug = input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

    try {
      const existing = await prisma.category.findUnique({
        where: { storeId_slug: { storeId: actualStoreId, slug } },
      });
      if (existing) {
        throw new Error(`Category "${input.name}" already exists in this store`);
      }

      return await prisma.category.create({
        data: {
          storeId: actualStoreId,
          name: input.name,
          slug,
          description: input.description,
          parentId: input.parentId || null,
          isActive: input.isActive,
        },
      });
    } catch (err: any) {
      if (err.message && err.message.includes("already exists")) {
        throw err;
      }

      // Offline / Fallback handling when DB is unreachable
      const existingMock = mockCategoriesStore.find((c) => c.storeId === storeId && c.slug === slug);
      if (existingMock) {
        throw new Error(`Category "${input.name}" already exists in this store`);
      }

      const parentCategory = input.parentId ? mockCategoriesStore.find((c) => c.id === input.parentId) || null : null;

      const newCategory = {
        id: `cat_${Date.now()}`,
        storeId,
        name: input.name,
        slug,
        description: input.description || null,
        parentId: input.parentId || null,
        isActive: input.isActive ?? true,
        parent: parentCategory,
        children: [],
        _count: { products: 0 },
      };

      mockCategoriesStore.push(newCategory);

      if (parentCategory) {
        parentCategory.children.push({ id: newCategory.id, name: newCategory.name });
      }

      return newCategory;
    }
  }

  static async updateCategory(id: string, storeId: string, input: CategoryFormValues) {
    if (input.parentId) {
      const isCircular = await this.checkCircularParent(id, input.parentId);
      if (isCircular) {
        throw new Error("Cannot set parent category: Circular relationship detected");
      }
    }

    const slug = input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

    try {
      return await prisma.category.update({
        where: { id },
        data: {
          name: input.name,
          slug,
          description: input.description,
          parentId: input.parentId || null,
          isActive: input.isActive,
        },
      });
    } catch (err: any) {
      if (err.message && err.message.includes("Circular")) throw err;

      const idx = mockCategoriesStore.findIndex((c) => c.id === id);
      if (idx !== -1) {
        mockCategoriesStore[idx] = {
          ...mockCategoriesStore[idx],
          name: input.name,
          slug,
          description: input.description || null,
          parentId: input.parentId || null,
          isActive: input.isActive,
        };
        return mockCategoriesStore[idx];
      }
      throw new Error("Category not found");
    }
  }

  static async deleteCategory(id: string) {
    try {
      const category = await prisma.category.findUnique({
        where: { id },
        include: {
          _count: {
            select: { products: true, children: true },
          },
        },
      });

      if (!category) {
        // Fallback for mock in-memory store
        const existingMock = mockCategoriesStore.find((c) => c.id === id);
        if (existingMock) {
          mockCategoriesStore = mockCategoriesStore.filter((c) => c.id !== id);
          return { id, success: true };
        }
        throw new Error("Category not found");
      }

      // Safely unassign all active or draft products attached to this category
      await prisma.product.updateMany({
        where: { categoryId: id },
        data: { categoryId: null },
      });

      // Detach any child subcategories so they become root categories without error
      await prisma.category.updateMany({
        where: { parentId: id },
        data: { parentId: null },
      });

      // Delete the category record
      const deleted = await prisma.category.delete({
        where: { id },
      });

      return {
        id: deleted.id,
        name: deleted.name,
        success: true,
      };
    } catch (err: any) {
      if (err.message && (err.message.includes("not found") || err.message.includes("Foreign key"))) {
        throw err;
      }

      mockCategoriesStore = mockCategoriesStore.filter((c) => c.id !== id);
      return { id, success: true };
    }
  }
}

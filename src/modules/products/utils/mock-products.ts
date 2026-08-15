/**
 * Shared in-memory mock product catalog used as a DB fallback in both
 * ProductService and SearchService so the navbar search always returns
 * the same products that appear in the product table.
 */
export interface MockProduct {
  id: string;
  storeId: string;
  name: string;
  sku: string;
  slug: string;
  categoryName: string;
  brandName: string;
  unitName: string;
  purchasePrice: number;
  sellingPrice: number;
  mrp: number;
  taxRate: number;
  trackInventory: boolean;
  isActive: boolean;
  primaryBarcode: string;
  updatedAt: string;
}

export const INITIAL_MOCK_PRODUCTS: MockProduct[] = [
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

/** In-memory mutable store used across the app during DB-offline fallback mode. */
export let mockProductsStore: MockProduct[] = [...INITIAL_MOCK_PRODUCTS];

export function getMockProductsStore() {
  return mockProductsStore;
}

export function setMockProductsStore(updater: (prev: MockProduct[]) => MockProduct[]) {
  mockProductsStore = updater(mockProductsStore);
}

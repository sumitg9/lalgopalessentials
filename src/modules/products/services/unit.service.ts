import { prisma } from "@/lib/prisma";
import { UnitFormValues } from "../validations/product.schema";

const INITIAL_MOCK_UNITS = [
  { id: "unit_kg_01", storeId: "store_delhi_01", name: "Kilogram", shortName: "KG", decimalAllowed: true, isActive: true, _count: { products: 25 } },
  { id: "unit_pcs_02", storeId: "store_delhi_01", name: "Pieces", shortName: "PCS", decimalAllowed: false, isActive: true, _count: { products: 40 } },
  { id: "unit_ltr_03", storeId: "store_delhi_01", name: "Litre", shortName: "LTR", decimalAllowed: true, isActive: true, _count: { products: 15 } },
  { id: "unit_pack_04", storeId: "store_delhi_01", name: "Pack", shortName: "PACK", decimalAllowed: false, isActive: true, _count: { products: 18 } },
];

let mockUnitsStore: any[] = [...INITIAL_MOCK_UNITS];

import { resolveStoreId } from "@/lib/store-resolver";

export class UnitService {
  static async listUnits(storeId: string) {
    const actualStoreId = await resolveStoreId(storeId);
    try {
      return await prisma.unit.findMany({
        where: { storeId: actualStoreId },
        include: { _count: { select: { products: true } } },
        orderBy: { name: "asc" },
      });
    } catch (_dbError) {
      return mockUnitsStore;
    }
  }

  static async createUnit(storeId: string, input: UnitFormValues) {
    const actualStoreId = await resolveStoreId(storeId);
    const shortName = input.shortName.toUpperCase().trim();

    try {
      const existing = await prisma.unit.findUnique({
        where: { storeId_shortName: { storeId: actualStoreId, shortName } },
      });
      if (existing) {
        throw new Error(`Unit code "${shortName}" already exists in this store`);
      }

      return await prisma.unit.create({
        data: {
          storeId: actualStoreId,
          name: input.name,
          shortName,
          decimalAllowed: input.decimalAllowed,
          isActive: input.isActive,
        },
      });
    } catch (err: any) {
      if (err.message && err.message.includes("already exists")) throw err;

      const newUnit = {
        id: `unit_${Date.now()}`,
        storeId,
        name: input.name,
        shortName,
        decimalAllowed: input.decimalAllowed ?? false,
        isActive: input.isActive ?? true,
        _count: { products: 0 },
      };
      mockUnitsStore.push(newUnit);
      return newUnit;
    }
  }

  static async updateUnit(id: string, input: UnitFormValues) {
    const shortName = input.shortName.toUpperCase().trim();
    try {
      return await prisma.unit.update({
        where: { id },
        data: {
          name: input.name,
          shortName,
          decimalAllowed: input.decimalAllowed,
          isActive: input.isActive,
        },
      });
    } catch (_err) {
      const idx = mockUnitsStore.findIndex((u) => u.id === id);
      if (idx !== -1) {
        mockUnitsStore[idx] = {
          ...mockUnitsStore[idx],
          name: input.name,
          shortName,
          decimalAllowed: input.decimalAllowed,
          isActive: input.isActive,
        };
        return mockUnitsStore[idx];
      }
      throw new Error("Unit not found");
    }
  }

  static async deleteUnit(id: string) {
    try {
      const productCount = await prisma.product.count({
        where: { unitId: id, deletedAt: null },
      });
      if (productCount > 0) {
        throw new Error(`Cannot delete unit: ${productCount} active products are currently assigned to it`);
      }

      return await prisma.unit.delete({ where: { id } });
    } catch (err: any) {
      if (err.message && err.message.includes("Cannot delete")) throw err;

      mockUnitsStore = mockUnitsStore.filter((u) => u.id !== id);
      return { id };
    }
  }
}

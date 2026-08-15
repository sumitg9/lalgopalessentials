import { prisma } from "@/lib/prisma";
import { BarcodeType } from "@/types/prisma-enums";

export class BarcodeService {
  static async addBarcode(
    storeId: string,
    productId: string,
    barcode: string,
    type: BarcodeType = "CODE128",
    variantId?: string,
    isPrimary: boolean = false
  ) {
    const existing = await prisma.barcode.findUnique({
      where: { storeId_barcode: { storeId, barcode } },
    });
    if (existing) {
      throw new Error(`Barcode "${barcode}" is already assigned in this store`);
    }

    if (isPrimary) {
      await prisma.barcode.updateMany({
        where: { storeId, productId, variantId: variantId || null },
        data: { isPrimary: false },
      });
    }

    return prisma.barcode.create({
      data: {
        storeId,
        productId,
        variantId: variantId || null,
        barcode,
        type,
        isPrimary,
        isActive: true,
      },
    });
  }

  static async removeBarcode(id: string) {
    return prisma.barcode.delete({ where: { id } });
  }

  static async setPrimaryBarcode(id: string, storeId: string, productId: string) {
    await prisma.barcode.updateMany({
      where: { storeId, productId },
      data: { isPrimary: false },
    });

    return prisma.barcode.update({
      where: { id },
      data: { isPrimary: true },
    });
  }
}

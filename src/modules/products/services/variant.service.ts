import { prisma } from "@/lib/prisma";
import { VariantItem } from "@/types/product.types";

export class ProductVariantService {
  static async createVariant(productId: string, storeId: string, input: VariantItem) {
    const existing = await prisma.productVariant.findUnique({
      where: { sku: input.sku },
    });
    if (existing) {
      throw new Error(`Variant SKU "${input.sku}" already exists`);
    }

    return prisma.$transaction(async (tx) => {
      const variant = await tx.productVariant.create({
        data: {
          productId,
          name: input.name,
          sku: input.sku,
          purchasePrice: input.purchasePrice,
          sellingPrice: input.sellingPrice,
          mrp: input.mrp,
          isActive: input.isActive,
        },
      });

      if (input.barcode) {
        await tx.barcode.create({
          data: {
            storeId,
            productId,
            variantId: variant.id,
            barcode: input.barcode,
            type: "CODE128",
            isPrimary: true,
          },
        });
      }

      return variant;
    });
  }

  static async updateVariant(id: string, input: VariantItem) {
    return prisma.productVariant.update({
      where: { id },
      data: {
        name: input.name,
        sku: input.sku,
        purchasePrice: input.purchasePrice,
        sellingPrice: input.sellingPrice,
        mrp: input.mrp,
        isActive: input.isActive,
      },
    });
  }

  static async deleteVariant(id: string) {
    return prisma.productVariant.delete({ where: { id } });
  }
}

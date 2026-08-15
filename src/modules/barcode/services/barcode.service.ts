import { prisma } from "@/lib/prisma";
import { Prisma, BarcodeType } from "@prisma/client";
import {
  BarcodeScanResult,
  ScanSource,
  BarcodeFilterParams,
  BarcodeListResult,
  BarcodeListItem,
  BarcodeFormValues,
} from "@/types/barcode.types";
import { validateBarcode } from "../validators/checksum-validator";
import { InventoryService } from "@/modules/inventory/services/inventory.service";
import { AuditService } from "@/services/audit.service";

export class BarcodeService {
  /**
   * Centralized performance-optimized exact barcode resolution contract.
   * Consumed by POS, Inventory Scanners, and Product Lookup.
   */
  static async resolveBarcode(
    code: string,
    storeId: string,
    source: ScanSource = "hardware"
  ): Promise<BarcodeScanResult> {
    const timestamp = new Date().toISOString();
    const trimmedCode = (code || "").trim();

    if (!trimmedCode) {
      return {
        code: trimmedCode,
        source,
        timestamp,
        status: "INVALID",
        message: "Scanned barcode code string is empty",
      };
    }

    // 1. Exact Database Index Query on (storeId, barcode)
    const record = await prisma.barcode.findUnique({
      where: {
        storeId_barcode: {
          storeId,
          barcode: trimmedCode,
        },
      },
      include: {
        product: {
          include: {
            category: { select: { name: true } },
            brand: { select: { name: true } },
            unit: { select: { name: true } },
            images: { where: { isPrimary: true }, take: 1 },
          },
        },
        variant: { select: { id: true, name: true, sku: true, sellingPrice: true } },
      },
    });

    // 2. Barcode Not Found
    if (!record || record.product.deletedAt) {
      return {
        code: trimmedCode,
        source,
        timestamp,
        status: "NOT_FOUND",
        message: `No product SKU found for barcode "${trimmedCode}" in this store`,
      };
    }

    // 3. Inactive Barcode Safety Check
    if (!record.isActive || !record.product.isActive) {
      return {
        code: trimmedCode,
        source,
        timestamp,
        status: "INACTIVE",
        message: `Barcode "${trimmedCode}" is inactive and cannot be billed`,
        product: {
          id: record.product.id,
          name: record.product.name,
          sku: record.product.sku,
          sellingPrice: Number(record.product.sellingPrice),
          purchasePrice: Number(record.product.purchasePrice),
          mrp: Number(record.product.mrp),
          taxRate: Number(record.product.taxRate),
          unitName: record.product.unit?.name || "PCS",
        },
      };
    }

    // 4. Fetch Live Inventory Stock Data
    const stockInfo = await InventoryService.getProductStock(
      storeId,
      record.productId,
      record.variantId || undefined
    );

    // 5. Return Successful BarcodeScanResult Contract
    return {
      code: trimmedCode,
      source,
      timestamp,
      status: "FOUND",
      message: "Barcode resolved successfully",
      product: {
        id: record.product.id,
        name: record.product.name,
        sku: record.product.sku,
        sellingPrice: record.variant ? Number(record.variant.sellingPrice) : Number(record.product.sellingPrice),
        purchasePrice: Number(record.product.purchasePrice),
        mrp: Number(record.product.mrp),
        taxRate: Number(record.product.taxRate),
        unitName: record.product.unit?.name || "PCS",
        categoryName: record.product.category?.name || undefined,
        brandName: record.product.brand?.name || undefined,
        imageUrl: record.product.images[0]?.url || undefined,
      },
      variant: record.variant
        ? {
            id: record.variant.id,
            name: record.variant.name,
            sku: record.variant.sku,
            sellingPrice: Number(record.variant.sellingPrice),
          }
        : null,
      barcode: {
        id: record.id,
        barcode: record.barcode,
        type: record.type,
        isPrimary: record.isPrimary,
        isActive: record.isActive,
      },
      inventory: stockInfo,
    };
  }

  /**
   * Retrieves paginated list of store barcodes.
   */
  static async listBarcodes(
    storeId: string,
    params: BarcodeFilterParams = {}
  ): Promise<BarcodeListResult> {
    const page = Math.max(1, params.page || 1);
    const pageSize = Math.min(100, Math.max(1, params.pageSize || 10));
    const skip = (page - 1) * pageSize;

    const where: Prisma.BarcodeWhereInput = {
      storeId,
      product: { deletedAt: null },
    };

    if (params.search) {
      const q = params.search.trim();
      where.OR = [
        { barcode: { contains: q, mode: "insensitive" } },
        { product: { name: { contains: q, mode: "insensitive" } } },
        { product: { sku: { contains: q, mode: "insensitive" } } },
      ];
    }

    if (params.type && params.type !== "ALL") {
      where.type = params.type;
    }

    if (params.productId) {
      where.productId = params.productId;
    }

    if (params.isActive !== undefined) {
      where.isActive = params.isActive;
    }

    if (params.isPrimary !== undefined) {
      where.isPrimary = params.isPrimary;
    }

    const [total, records] = await Promise.all([
      prisma.barcode.count({ where }),
      prisma.barcode.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: "desc" },
        include: {
          product: {
            include: {
              category: { select: { name: true } },
              brand: { select: { name: true } },
            },
          },
          variant: { select: { name: true } },
        },
      }),
    ]);

    const items: BarcodeListItem[] = records.map((b) => ({
      id: b.id,
      storeId: b.storeId,
      productId: b.productId,
      productName: b.product.name,
      sku: b.product.sku,
      variantId: b.variantId,
      variantName: b.variant?.name || undefined,
      barcode: b.barcode,
      type: b.type,
      isPrimary: b.isPrimary,
      isActive: b.isActive,
      categoryName: b.product.category?.name || undefined,
      brandName: b.product.brand?.name || undefined,
      sellingPrice: Number(b.product.sellingPrice),
      createdAt: b.createdAt.toISOString(),
      updatedAt: b.updatedAt.toISOString(),
    }));

    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize) || 1,
    };
  }

  /**
   * Registers a new barcode for a product or variant.
   */
  static async createBarcode(storeId: string, userId: string, input: BarcodeFormValues) {
    const { productId, variantId, barcode, type, isPrimary, isActive } = input;
    const trimmedCode = barcode.trim();

    // 1. Check Format Validation
    const valResult = validateBarcode(trimmedCode, type);
    if (!valResult.isValid) {
      throw new Error(valResult.message || "Invalid barcode code format");
    }

    // 2. Uniqueness Validation
    const existing = await prisma.barcode.findUnique({
      where: { storeId_barcode: { storeId, barcode: trimmedCode } },
    });
    if (existing) {
      throw new Error(`Barcode "${trimmedCode}" is already assigned to another product in this store`);
    }

    return prisma.$transaction(async (tx) => {
      // If setting as primary, reset existing primary barcode for this product/variant
      if (isPrimary) {
        await tx.barcode.updateMany({
          where: {
            storeId,
            productId,
            variantId: variantId || null,
          },
          data: { isPrimary: false },
        });
      }

      const newBarcode = await tx.barcode.create({
        data: {
          storeId,
          productId,
          variantId: variantId || null,
          barcode: trimmedCode,
          type,
          isPrimary,
          isActive,
        },
      });

      await AuditService.logSecurityEvent({
        storeId,
        userId,
        action: "BARCODE_CREATE",
        entity: "Barcode",
        entityId: newBarcode.id,
        newValues: { barcode: trimmedCode, type, productId, isPrimary },
      });

      return newBarcode;
    });
  }

  /**
   * Updates an existing barcode.
   */
  static async updateBarcode(id: string, storeId: string, userId: string, input: Partial<BarcodeFormValues>) {
    const existing = await prisma.barcode.findFirst({
      where: { id, storeId },
    });

    if (!existing) {
      throw new Error("Barcode record not found");
    }

    return prisma.$transaction(async (tx) => {
      if (input.isPrimary) {
        await tx.barcode.updateMany({
          where: {
            storeId,
            productId: existing.productId,
            variantId: existing.variantId || null,
          },
          data: { isPrimary: false },
        });
      }

      const updated = await tx.barcode.update({
        where: { id },
        data: {
          barcode: input.barcode ? input.barcode.trim() : undefined,
          type: input.type,
          isPrimary: input.isPrimary,
          isActive: input.isActive,
        },
      });

      await AuditService.logSecurityEvent({
        storeId,
        userId,
        action: "BARCODE_UPDATE",
        entity: "Barcode",
        entityId: id,
        oldValues: { barcode: existing.barcode, isPrimary: existing.isPrimary, isActive: existing.isActive },
        newValues: { barcode: updated.barcode, isPrimary: updated.isPrimary, isActive: updated.isActive },
      });

      return updated;
    });
  }

  /**
   * Deactivates or deletes a barcode.
   */
  static async deleteBarcode(id: string, storeId: string, userId: string) {
    const existing = await prisma.barcode.findFirst({
      where: { id, storeId },
    });

    if (!existing) {
      throw new Error("Barcode record not found");
    }

    await AuditService.logSecurityEvent({
      storeId,
      userId,
      action: "BARCODE_DELETE",
      entity: "Barcode",
      entityId: id,
      oldValues: { barcode: existing.barcode },
    });

    return prisma.barcode.delete({ where: { id } });
  }

  /**
   * Sets a specific barcode as primary.
   */
  static async setPrimaryBarcode(id: string, storeId: string, userId: string) {
    const target = await prisma.barcode.findFirst({ where: { id, storeId } });
    if (!target) throw new Error("Barcode record not found");

    return this.updateBarcode(id, storeId, userId, { isPrimary: true });
  }
}

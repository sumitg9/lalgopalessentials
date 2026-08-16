import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { ComboListItem, ComboFormValues } from "@/types/promotions.types";
import { AuditService } from "@/services/audit.service";
import { ComboEngine } from "@/modules/combos/services/combo-engine.service";

export class ComboService {
  /**
   * Retrieves all Combo bundles for a store.
   */
  static async listCombos(storeId: string): Promise<ComboListItem[]> {
    const records = await prisma.combo.findMany({
      where: { storeId },
      orderBy: { createdAt: "desc" },
      include: {
        items: {
          include: {
            product: { select: { name: true } },
          },
        },
      },
    });

    return records.map((c) => ({
      id: c.id,
      name: c.name,
      sku: c.sku,
      price: Number(c.price),
      startDate: c.startDate?.toISOString() || null,
      endDate: c.endDate?.toISOString() || null,
      isActive: c.isActive,
      items: c.items.map((i) => ({
        productId: i.productId,
        productName: i.product.name,
        quantity: Number(i.quantity),
      })),
      createdAt: c.createdAt.toISOString(),
    }));
  }

  /**
   * Evaluates if cart items qualify for active Combo bundle pricing and calculates savings.
   */
  static async evaluateCartCombos(
    storeId: string,
    cartItems: { productId: string; quantity: number; unitPrice: number }[]
  ): Promise<{ comboSavings: number; matchedCombos: string[] }> {
    const res = await ComboEngine.evaluateCartCombos(storeId, cartItems);
    return {
      comboSavings: res.totalComboSavings,
      matchedCombos: res.matchedCombos.map((m) => m.comboName),
    };
  }

  /**
   * Creates a new Combo bundle.
   */
  static async createCombo(storeId: string, userId: string, input: ComboFormValues) {
    if (!input.items || input.items.length === 0) {
      throw new Error("Combo bundle must contain at least one item");
    }

    const combo = await prisma.combo.create({
      data: {
        storeId,
        name: input.name,
        sku: input.sku.trim().toUpperCase(),
        price: new Prisma.Decimal(input.price),
        startDate: input.startDate ? new Date(input.startDate) : null,
        endDate: input.endDate ? new Date(input.endDate) : null,
        isActive: input.isActive ?? true,
        items: {
          create: input.items.map((i) => ({
            productId: i.productId,
            quantity: new Prisma.Decimal(i.quantity),
          })),
        },
      },
    });

    await AuditService.logSecurityEvent({
      storeId,
      userId,
      action: "COMBO_CREATE",
      entity: "Combo",
      entityId: combo.id,
      newValues: { name: combo.name, price: input.price },
    });

    return combo;
  }

  /**
   * Toggles active/inactive status of a combo.
   */
  static async toggleComboStatus(storeId: string, userId: string, comboId: string, isActive: boolean) {
    const combo = await prisma.combo.findFirst({
      where: { id: comboId, storeId },
    });

    if (!combo) {
      throw new Error("Combo bundle not found");
    }

    const updated = await prisma.combo.update({
      where: { id: comboId },
      data: { isActive },
    });

    await AuditService.logSecurityEvent({
      storeId,
      userId,
      action: "COMBO_STATUS_CHANGE",
      entity: "Combo",
      entityId: comboId,
      newValues: { isActive, name: combo.name },
    });

    return updated;
  }

  /**
   * Deletes a combo bundle.
   */
  static async deleteCombo(storeId: string, userId: string, comboId: string) {
    const combo = await prisma.combo.findFirst({
      where: { id: comboId, storeId },
    });

    if (!combo) {
      throw new Error("Combo bundle not found");
    }

    await prisma.comboItem.deleteMany({
      where: { comboId },
    });

    const deleted = await prisma.combo.delete({
      where: { id: comboId },
    });

    await AuditService.logSecurityEvent({
      storeId,
      userId,
      action: "COMBO_DELETE",
      entity: "Combo",
      entityId: comboId,
      oldValues: { name: combo.name },
    });

    return deleted;
  }
}

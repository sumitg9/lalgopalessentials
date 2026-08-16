import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { DiscountListItem, DiscountFormValues } from "@/types/promotions.types";
import { AuditService } from "@/services/audit.service";
import { resolveStoreId } from "@/lib/store-resolver";

export class DiscountService {
  /**
   * Retrieves all discounts and promotional offers for a store.
   */
  static async listDiscounts(storeId: string): Promise<DiscountListItem[]> {
    const actualStoreId = await resolveStoreId(storeId);
    const records = await prisma.discount.findMany({
      where: { storeId: actualStoreId },
      orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
    });

    return records.map((d) => ({
      id: d.id,
      name: d.name,
      type: d.type as any,
      value: Number(d.value),
      startDate: d.startDate.toISOString(),
      endDate: d.endDate.toISOString(),
      priority: d.priority,
      isActive: d.isActive,
      createdAt: d.createdAt.toISOString(),
    }));
  }

  /**
   * Creates a new store discount offer.
   */
  static async createDiscount(storeId: string, userId: string, input: DiscountFormValues) {
    const actualStoreId = await resolveStoreId(storeId);
    if (!input.name) throw new Error("Discount offer name cannot be empty");

    const discount = await prisma.discount.create({
      data: {
        storeId: actualStoreId,
        name: input.name,
        type: input.type,
        value: new Prisma.Decimal(input.value),
        startDate: new Date(input.startDate),
        endDate: new Date(input.endDate),
        priority: input.priority || 0,
        isActive: input.isActive ?? true,
      },
    });

    await AuditService.logSecurityEvent({
      storeId: actualStoreId,
      userId,
      action: "DISCOUNT_CREATE",
      entity: "Discount",
      entityId: discount.id,
      newValues: { name: discount.name, type: input.type, value: input.value },
    });

    return discount;
  }

  /**
   * Toggles active/inactive status of a discount offer.
   */
  static async toggleDiscountStatus(storeId: string, userId: string, discountId: string, isActive: boolean) {
    const actualStoreId = await resolveStoreId(storeId);
    const discount = await prisma.discount.findFirst({
      where: { id: discountId, storeId: actualStoreId },
    });

    if (!discount) {
      throw new Error("Discount offer not found");
    }

    const updated = await prisma.discount.update({
      where: { id: discountId },
      data: { isActive },
    });

    await AuditService.logSecurityEvent({
      storeId: actualStoreId,
      userId,
      action: "DISCOUNT_STATUS_CHANGE",
      entity: "Discount",
      entityId: discountId,
      newValues: { isActive, name: discount.name },
    });

    return updated;
  }

  /**
   * Updates an existing discount offer.
   */
  static async updateDiscount(storeId: string, userId: string, discountId: string, input: Partial<DiscountFormValues>) {
    const actualStoreId = await resolveStoreId(storeId);
    const discount = await prisma.discount.findFirst({
      where: { id: discountId, storeId: actualStoreId },
    });

    if (!discount) {
      throw new Error("Discount offer not found");
    }

    const updated = await prisma.discount.update({
      where: { id: discountId },
      data: {
        ...(input.name ? { name: input.name } : {}),
        ...(input.type ? { type: input.type } : {}),
        ...(input.value !== undefined ? { value: new Prisma.Decimal(input.value) } : {}),
        ...(input.startDate ? { startDate: new Date(input.startDate) } : {}),
        ...(input.endDate ? { endDate: new Date(input.endDate) } : {}),
        ...(input.priority !== undefined ? { priority: input.priority } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
    });

    await AuditService.logSecurityEvent({
      storeId: actualStoreId,
      userId,
      action: "DISCOUNT_UPDATE",
      entity: "Discount",
      entityId: discountId,
      newValues: { name: discount.name, ...input },
    });

    return updated;
  }

  /**
   * Deletes a discount offer.
   */
  static async deleteDiscount(storeId: string, userId: string, discountId: string) {
    const actualStoreId = await resolveStoreId(storeId);
    const discount = await prisma.discount.findFirst({
      where: { id: discountId, storeId: actualStoreId },
    });

    if (!discount) {
      throw new Error("Discount offer not found");
    }

    const deleted = await prisma.discount.delete({
      where: { id: discountId },
    });

    await AuditService.logSecurityEvent({
      storeId: actualStoreId,
      userId,
      action: "DISCOUNT_DELETE",
      entity: "Discount",
      entityId: discountId,
      oldValues: { name: discount.name },
    });

    return deleted;
  }
}

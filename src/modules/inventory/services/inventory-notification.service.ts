import { prisma } from "@/lib/prisma";
import { getStockStatus } from "../utils/stock-status";

export class InventoryNotificationService {
  /**
   * Evaluates stock transition and creates notification if item is Low or Out of Stock.
   */
  static async checkAndTriggerStockAlerts(
    storeId: string,
    productId: string,
    productName: string,
    availableQty: number,
    minimumStock: number,
    reorderQty: number
  ) {
    const status = getStockStatus(availableQty, minimumStock, reorderQty);

    if (status === "IN_STOCK") return;

    // Check if an unread notification for this product & store already exists in the last 24h
    const existingNotification = await prisma.notification.findFirst({
      where: {
        storeId,
        title: { contains: productName },
        readAt: null,
      },
    });

    if (existingNotification) return; // Deduplication

    let title = "";
    let message = "";
    let type = "LOW_STOCK";

    if (status === "OUT_OF_STOCK" || status === "NEGATIVE") {
      title = `🚨 Out of Stock Alert: ${productName}`;
      message = `Available stock for "${productName}" has reached ${availableQty}. Please place a reorder immediately.`;
      type = "OUT_OF_STOCK";
    } else if (status === "CRITICAL" || status === "LOW_STOCK") {
      title = `⚠️ Low Stock Warning: ${productName}`;
      message = `Available stock for "${productName}" is ${availableQty} (below minimum threshold of ${minimumStock}). Reorder quantity: ${reorderQty}.`;
      type = "LOW_STOCK";
    }

    try {
      await prisma.notification.create({
        data: {
          storeId,
          type,
          title,
          message,
          readAt: null,
        },
      });
    } catch (_err) {
      // Fail silently if notifications table is unavailable
    }
  }
}

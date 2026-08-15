import { StockStatus } from "@/types/inventory.types";

/**
 * Centralized resolution logic for stock status.
 *
 * OUT_OF_STOCK: available <= 0 (if allowNegativeStock is false, or available === 0)
 * NEGATIVE: available < 0 (when negative stock is enabled)
 * CRITICAL: available > 0 AND available < minimumStock
 * LOW_STOCK: available >= minimumStock AND available <= reorderQuantity
 * IN_STOCK: available > reorderQuantity
 */
export function getStockStatus(
  availableQuantity: number,
  minimumStock: number = 5,
  reorderQuantity: number = 10
): StockStatus {
  if (availableQuantity < 0) {
    return "NEGATIVE";
  }

  if (availableQuantity === 0) {
    return "OUT_OF_STOCK";
  }

  if (availableQuantity > 0 && availableQuantity < minimumStock) {
    return "CRITICAL";
  }

  if (availableQuantity >= minimumStock && availableQuantity <= reorderQuantity) {
    return "LOW_STOCK";
  }

  return "IN_STOCK";
}

/**
 * Returns human-readable label and badge variant for stock status.
 */
export function getStockStatusMeta(status: StockStatus): {
  label: string;
  variant: "success" | "warning" | "destructive" | "secondary" | "outline";
} {
  switch (status) {
    case "IN_STOCK":
      return { label: "In Stock", variant: "success" };
    case "LOW_STOCK":
      return { label: "Low Stock", variant: "warning" };
    case "CRITICAL":
      return { label: "Critical Stock", variant: "destructive" };
    case "OUT_OF_STOCK":
      return { label: "Out of Stock", variant: "destructive" };
    case "NEGATIVE":
      return { label: "Negative Stock", variant: "destructive" };
    default:
      return { label: "Unknown", variant: "outline" };
  }
}

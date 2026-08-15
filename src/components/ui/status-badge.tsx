import * as React from "react";
import { Badge } from "./badge";

export type InventoryStatus = "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK" | "CRITICAL";
export type OrderStatusType = "PENDING" | "COMPLETED" | "CANCELLED" | "RETURNED" | "HELD" | "DRAFT";
export type PaymentStatusType = "PAID" | "PARTIAL" | "UNPAID" | "REFUNDED";

interface StatusBadgeProps {
  type: "inventory" | "order" | "payment";
  status: InventoryStatus | OrderStatusType | PaymentStatusType | string;
  className?: string;
}

export function StatusBadge({ type, status, className }: StatusBadgeProps) {
  if (type === "inventory") {
    switch (status) {
      case "CRITICAL":
      case "OUT_OF_STOCK":
        return <Badge variant="destructive" className={className}>Out of Stock</Badge>;
      case "LOW_STOCK":
        return <Badge variant="warning" className={className}>Low Stock</Badge>;
      case "IN_STOCK":
      default:
        return <Badge variant="success" className={className}>In Stock</Badge>;
    }
  }

  if (type === "order") {
    switch (status) {
      case "COMPLETED":
        return <Badge variant="success" className={className}>Completed</Badge>;
      case "PENDING":
      case "HELD":
        return <Badge variant="warning" className={className}>Pending</Badge>;
      case "CANCELLED":
      case "RETURNED":
        return <Badge variant="destructive" className={className}>{status}</Badge>;
      default:
        return <Badge variant="outline" className={className}>{status}</Badge>;
    }
  }

  if (type === "payment") {
    switch (status) {
      case "PAID":
        return <Badge variant="success" className={className}>Paid</Badge>;
      case "PARTIAL":
        return <Badge variant="warning" className={className}>Partial</Badge>;
      case "UNPAID":
      case "REFUNDED":
        return <Badge variant="destructive" className={className}>{status}</Badge>;
      default:
        return <Badge variant="outline" className={className}>{status}</Badge>;
    }
  }

  return <Badge variant="outline" className={className}>{status}</Badge>;
}

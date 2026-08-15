"use client";

import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { StockStatus } from "@/types/inventory.types";
import { getStockStatusMeta } from "../utils/stock-status";

interface StockStatusBadgeProps {
  status: StockStatus;
  className?: string;
}

export function StockStatusBadge({ status, className }: StockStatusBadgeProps) {
  const meta = getStockStatusMeta(status);
  return (
    <Badge variant={meta.variant} className={className}>
      {meta.label}
    </Badge>
  );
}

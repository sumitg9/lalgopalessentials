"use client";

import * as React from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { InventoryValuationCard } from "@/modules/inventory/components/InventoryValuationCard";
import { InventoryValuationService } from "@/modules/inventory/services/inventory-valuation.service";
import { InventoryValuationSummary } from "@/types/inventory.types";
import { CardSkeleton } from "@/components/ui/skeleton";

export default function InventoryValuationPage() {
  const [summary, setSummary] = React.useState<InventoryValuationSummary | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);

  const storeId = "store_delhi_01";

  React.useEffect(() => {
    InventoryValuationService.getValuationSummary(storeId)
      .then((data) => setSummary(data))
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-7xl mx-auto p-4">
        <CardSkeleton />
      </div>
    );
  }

  if (!summary) return null;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <PageHeader
        title="Inventory Valuation Report"
        description="Real-time physical stock valuation, average unit costs, and category financial breakdown"
      />

      <InventoryValuationCard summary={summary} />
    </div>
  );
}

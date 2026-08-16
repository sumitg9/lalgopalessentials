"use client";

import * as React from "react";
import { Plus, RefreshCw, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { DiscountDirectoryTable } from "@/modules/promotions/components/DiscountDirectoryTable";
import { DiscountFormModal } from "@/modules/promotions/components/DiscountFormModal";
import {
  listDiscountsAction,
  createDiscountAction,
  toggleDiscountStatusAction,
  deleteDiscountAction,
} from "@/modules/promotions/actions/promotions.actions";
import { DiscountListItem, DiscountFormValues } from "@/types/promotions.types";
import { PermissionGate } from "@/components/auth/PermissionGate";

export default function DiscountsDirectoryPage() {
  const storeId = "cmsu2u68y0000r6yo5x12tu79";
  const userId = "usr_admin";

  const [discounts, setDiscounts] = React.useState<DiscountListItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [createModalOpen, setCreateModalOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const fetchDiscounts = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const list = await listDiscountsAction(storeId);
      setDiscounts(list);
    } catch (_err) {
      setDiscounts([]);
    } finally {
      setIsLoading(false);
    }
  }, [storeId]);

  React.useEffect(() => {
    fetchDiscounts();
  }, [fetchDiscounts]);

  const handleCreateDiscount = async (values: DiscountFormValues) => {
    setIsSubmitting(true);
    try {
      await createDiscountAction(storeId, userId, values);
      setCreateModalOpen(false);
      fetchDiscounts();
    } catch (err: any) {
      alert(err.message || "Failed to create discount offer");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (discountId: string, isActive: boolean) => {
    try {
      await toggleDiscountStatusAction(storeId, userId, discountId, isActive);
      setDiscounts((prev) => prev.map((d) => (d.id === discountId ? { ...d, isActive } : d)));
    } catch (err: any) {
      alert(err.message || "Failed to toggle discount status");
      fetchDiscounts();
    }
  };

  const handleDeleteDiscount = async (discountId: string) => {
    try {
      await deleteDiscountAction(storeId, userId, discountId);
      setDiscounts((prev) => prev.filter((d) => d.id !== discountId));
    } catch (err: any) {
      alert(err.message || "Failed to delete discount offer");
      fetchDiscounts();
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <PageHeader
        title="Store Discounts & Promotional Offers"
        description="Configure automated percentage/fixed discounts, flash sales, seasonal campaigns, and enable/disable offers on demand"
      >
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={fetchDiscounts}
            disabled={isLoading}
            className="h-8 gap-1 text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </Button>

          <PermissionGate permission="discounts.create">
            <Button
              variant="emerald"
              size="sm"
              onClick={() => setCreateModalOpen(true)}
              className="gap-1 font-bold text-xs h-8"
            >
              <Plus className="h-4 w-4" /> Create Discount Offer
            </Button>
          </PermissionGate>
        </div>
      </PageHeader>

      <DiscountDirectoryTable
        items={discounts}
        isLoading={isLoading}
        onToggleStatus={handleToggleStatus}
        onDelete={handleDeleteDiscount}
      />

      <DiscountFormModal
        open={createModalOpen}
        onOpenChange={setCreateModalOpen}
        onSubmit={handleCreateDiscount}
        isLoading={isSubmitting}
      />
    </div>
  );
}

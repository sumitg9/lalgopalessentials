"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { ComboDirectoryTable } from "@/modules/promotions/components/ComboDirectoryTable";
import { ComboFormModal } from "@/modules/promotions/components/ComboFormModal";
import {
  listCombosAction,
  createComboAction,
} from "@/modules/promotions/actions/promotions.actions";
import { ComboListItem, ComboFormValues } from "@/types/promotions.types";
import { PermissionGate } from "@/components/auth/PermissionGate";

export default function CombosDirectoryPage() {
  const storeId = "store_delhi_01";
  const userId = "usr_admin";

  const [combos, setCombos] = React.useState<ComboListItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [createModalOpen, setCreateModalOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const fetchCombos = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const list = await listCombosAction(storeId);
      setCombos(list);
    } catch (_err) {
      setCombos([]);
    } finally {
      setIsLoading(false);
    }
  }, [storeId]);

  React.useEffect(() => {
    fetchCombos();
  }, [fetchCombos]);

  const handleCreateCombo = async (values: ComboFormValues) => {
    setIsSubmitting(true);
    try {
      await createComboAction(storeId, userId, values);
      setCreateModalOpen(false);
      fetchCombos();
    } catch (err: any) {
      alert(err.message || "Failed to create combo bundle");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <PageHeader
        title="Combo Pricing & Product Bundles"
        description="Create product bundle offers, fixed package prices, and multi-item promotional deals"
      >
        <PermissionGate permission="combos.create">
          <Button variant="emerald" size="sm" onClick={() => setCreateModalOpen(true)} className="gap-1 font-bold text-xs">
            <Plus className="h-4 w-4" /> Create Combo Offer
          </Button>
        </PermissionGate>
      </PageHeader>

      <ComboDirectoryTable
        items={combos}
        isLoading={isLoading}
      />

      <ComboFormModal
        open={createModalOpen}
        onOpenChange={setCreateModalOpen}
        onSubmit={handleCreateCombo}
        isLoading={isSubmitting}
      />
    </div>
  );
}

"use client";

import * as React from "react";
import { Plus, RefreshCw } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { ComboDirectoryTable } from "@/modules/promotions/components/ComboDirectoryTable";
import { ComboFormModal } from "@/modules/promotions/components/ComboFormModal";
import {
  listCombosAction,
  createComboAction,
  toggleComboStatusAction,
  deleteComboAction,
} from "@/modules/promotions/actions/promotions.actions";
import { ComboListItem, ComboFormValues } from "@/types/promotions.types";
import { PermissionGate } from "@/components/auth/PermissionGate";

export default function CombosDirectoryPage() {
  const storeId = "cmsu2u68y0000r6yo5x12tu79";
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

  const handleToggleStatus = async (comboId: string, isActive: boolean) => {
    try {
      await toggleComboStatusAction(storeId, userId, comboId, isActive);
      setCombos((prev) => prev.map((c) => (c.id === comboId ? { ...c, isActive } : c)));
    } catch (err: any) {
      alert(err.message || "Failed to toggle combo status");
      fetchCombos();
    }
  };

  const handleDeleteCombo = async (comboId: string) => {
    try {
      await deleteComboAction(storeId, userId, comboId);
      setCombos((prev) => prev.filter((c) => c.id !== comboId));
    } catch (err: any) {
      alert(err.message || "Failed to delete combo bundle");
      fetchCombos();
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <PageHeader
        title="Combo Pricing & Product Bundles"
        description="Create product bundle offers, fixed package prices, and enable/disable bundles as needed"
      >
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={fetchCombos}
            disabled={isLoading}
            className="h-8 gap-1 text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </Button>

          <PermissionGate permission="combos.create">
            <Button
              variant="emerald"
              size="sm"
              onClick={() => setCreateModalOpen(true)}
              className="gap-1 font-bold text-xs h-8"
            >
              <Plus className="h-4 w-4" /> Create Combo Offer
            </Button>
          </PermissionGate>
        </div>
      </PageHeader>

      <ComboDirectoryTable
        items={combos}
        isLoading={isLoading}
        onToggleStatus={handleToggleStatus}
        onDelete={handleDeleteCombo}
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

"use client";

import * as React from "react";
import { Plus, RefreshCw, Layers, TrendingUp, DollarSign } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { PurchaseDirectoryTable } from "@/modules/purchases/components/PurchaseDirectoryTable";
import { PurchaseFormModal } from "@/modules/purchases/components/PurchaseFormModal";
import {
  listPurchasesAction,
  createPurchaseAction,
  getInventoryValuationAction,
} from "@/modules/purchases/actions/purchase.actions";
import { listSuppliersAction } from "@/modules/suppliers/actions/supplier.actions";
import { listProductsAction } from "@/modules/products/actions/product.actions";
import { CreatePurchaseInput } from "@/modules/purchases/services/purchase.service";
import { formatCurrency } from "@/lib/utils";

export default function PurchasesPage() {
  const storeId = "cmsu2u68y0000r6yo5x12tu79";
  const userId = "usr_admin";

  const [purchases, setPurchases] = React.useState<any[]>([]);
  const [suppliers, setSuppliers] = React.useState<any[]>([]);
  const [products, setProducts] = React.useState<any[]>([]);
  const [valuation, setValuation] = React.useState<any>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [modalOpen, setModalOpen] = React.useState(false);

  const loadData = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const [purchList, suppList, prodList, valData] = await Promise.all([
        listPurchasesAction(storeId),
        listSuppliersAction(storeId),
        listProductsAction(storeId),
        getInventoryValuationAction(storeId),
      ]);
      setPurchases(purchList || []);
      setSuppliers(suppList || []);
      setProducts(
        (prodList || []).map((p: any) => ({
          id: p.id,
          name: p.name,
          sku: p.sku,
          purchasePrice: Number(p.purchasePrice || p.averageCost || 0),
        }))
      );
      setValuation(valData);
    } catch (_err) {
      // safe fallback
    } finally {
      setIsLoading(false);
    }
  }, [storeId]);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreatePurchase = async (data: CreatePurchaseInput) => {
    setIsSubmitting(true);
    try {
      await createPurchaseAction(storeId, userId, data);
      setModalOpen(false);
      await loadData();
    } catch (err: any) {
      alert(err.message || "Failed to record purchase");
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalInwardSpend = purchases.reduce((sum, p) => sum + p.total, 0);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <PageHeader
        title="Purchase Orders, Inward Stock & FIFO Batches"
        description="Record supplier invoices, inward purchase lots, assign batch-level costs, and maintain authoritative FIFO stock deductions"
      >
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={loadData}
            disabled={isLoading}
            className="h-8 gap-1 text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </Button>

          <Button
            variant="emerald"
            size="sm"
            onClick={() => setModalOpen(true)}
            className="gap-1 font-bold text-xs h-8"
          >
            <Plus className="h-4 w-4" /> Record Purchase / Inward Stock
          </Button>
        </div>
      </PageHeader>

      {/* KPI Overview Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-card p-4 rounded-xl border shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Total Inward Purchases</span>
            <Layers className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-foreground font-mono">{purchases.length}</p>
        </div>

        <div className="bg-card p-4 rounded-xl border shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Cumulative Inward Value</span>
            <DollarSign className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-foreground font-mono">
            {formatCurrency(totalInwardSpend)}
          </p>
        </div>

        <div className="bg-card p-4 rounded-xl border shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Active FIFO Batches</span>
            <Layers className="h-4 w-4 text-blue-600" />
          </div>
          <p className="text-2xl font-black text-foreground font-mono">
            {valuation?.activeBatchesCount || 0}
          </p>
        </div>

        <div className="bg-card p-4 rounded-xl border shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Current FIFO Valuation</span>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-emerald-600 font-mono">
            {formatCurrency(valuation?.totalCostValuation || 0)}
          </p>
        </div>
      </div>

      <PurchaseDirectoryTable purchases={purchases} isLoading={isLoading} />

      <PurchaseFormModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        onSubmit={handleCreatePurchase}
        suppliers={suppliers}
        products={products}
        isLoading={isSubmitting}
      />
    </div>
  );
}

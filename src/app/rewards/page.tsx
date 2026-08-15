"use client";

import * as React from "react";
import { SlidersHorizontal } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { LoyaltySummaryCards } from "@/modules/loyalty/components/LoyaltySummaryCards";
import { LoyaltyLedgerTable } from "@/modules/loyalty/components/LoyaltyLedgerTable";
import { PointAdjustmentModal } from "@/modules/loyalty/components/PointAdjustmentModal";
import {
  getLoyaltySummaryStatsAction,
  listTransactionsAction,
  adjustPointsManuallyAction,
} from "@/modules/loyalty/actions/loyalty.actions";
import { LoyaltySummaryStats, LoyaltyTransactionItem, LoyaltyAdjustmentInput } from "@/types/loyalty.types";
import { PermissionGate } from "@/components/auth/PermissionGate";

export default function LoyaltyRewardsPage() {
  const storeId = "store_delhi_01";
  const userId = "usr_admin";

  const [stats, setStats] = React.useState<LoyaltySummaryStats>({
    totalMembers: 0,
    totalPointsIssued: 0,
    totalPointsRedeemed: 0,
    netOutstandingPoints: 0,
    totalRewardDiscountGiven: 0,
  });

  const [items, setItems] = React.useState<LoyaltyTransactionItem[]>([]);
  const [total, setTotal] = React.useState(0);
  const [page, setPage] = React.useState(1);
  const [pageSize] = React.useState(10);
  const [totalPages, setTotalPages] = React.useState(1);
  const [isLoading, setIsLoading] = React.useState(true);
  const [adjustModalOpen, setAdjustModalOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const fetchLoyaltyData = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const [statsRes, txnsRes] = await Promise.all([
        getLoyaltySummaryStatsAction(storeId),
        listTransactionsAction(storeId, { page, pageSize }),
      ]);
      setStats(statsRes);
      setItems(txnsRes.items);
      setTotal(txnsRes.total);
      setTotalPages(txnsRes.totalPages);
    } catch (_err) {
      setItems([]);
    } finally {
      setIsLoading(false);
    }
  }, [storeId, page, pageSize]);

  React.useEffect(() => {
    fetchLoyaltyData();
  }, [fetchLoyaltyData]);

  const handleAdjustPoints = async (input: LoyaltyAdjustmentInput) => {
    setIsSubmitting(true);
    try {
      await adjustPointsManuallyAction(storeId, userId, input);
      setAdjustModalOpen(false);
      fetchLoyaltyData();
    } catch (err: any) {
      alert(err.message || "Failed to adjust customer reward points");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <PageHeader
        title="Loyalty Rewards & Points Ledger"
        description="Monitor customer reward accounts, point accumulation rules (100 pts = ₹10), redemptions, and staff ledger adjustments"
      >
        <PermissionGate permission="rewards.adjust">
          <Button variant="emerald" size="sm" onClick={() => setAdjustModalOpen(true)} className="gap-1 font-bold text-xs">
            <SlidersHorizontal className="h-4 w-4" /> Manual Point Adjustment
          </Button>
        </PermissionGate>
      </PageHeader>

      <LoyaltySummaryCards stats={stats} />

      <LoyaltyLedgerTable
        items={items}
        total={total}
        page={page}
        pageSize={pageSize}
        totalPages={totalPages}
        isLoading={isLoading}
        onPageChange={setPage}
      />

      <PointAdjustmentModal
        open={adjustModalOpen}
        onOpenChange={setAdjustModalOpen}
        onSubmit={handleAdjustPoints}
        isLoading={isSubmitting}
      />
    </div>
  );
}

"use client";

import * as React from "react";
import { Plus, RefreshCw } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { CouponDirectoryTable } from "@/modules/promotions/components/CouponDirectoryTable";
import { CouponFormModal } from "@/modules/promotions/components/CouponFormModal";
import {
  listCouponsAction,
  createCouponAction,
  toggleCouponStatusAction,
  deleteCouponAction,
} from "@/modules/promotions/actions/promotions.actions";
import { CouponListItem, CouponFormValues } from "@/types/promotions.types";
import { PermissionGate } from "@/components/auth/PermissionGate";

export default function CouponsDirectoryPage() {
  const storeId = "cmsu2u68y0000r6yo5x12tu79";
  const userId = "usr_admin";

  const [coupons, setCoupons] = React.useState<CouponListItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [createModalOpen, setCreateModalOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const fetchCoupons = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const list = await listCouponsAction(storeId);
      setCoupons(list);
    } catch (_err) {
      setCoupons([]);
    } finally {
      setIsLoading(false);
    }
  }, [storeId]);

  React.useEffect(() => {
    fetchCoupons();
  }, [fetchCoupons]);

  const handleCreateCoupon = async (values: CouponFormValues) => {
    setIsSubmitting(true);
    try {
      await createCouponAction(storeId, userId, values);
      setCreateModalOpen(false);
      fetchCoupons();
    } catch (err: any) {
      alert(err.message || "Failed to create coupon code");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (couponId: string, isActive: boolean) => {
    try {
      await toggleCouponStatusAction(storeId, userId, couponId, isActive);
      setCoupons((prev) => prev.map((c) => (c.id === couponId ? { ...c, isActive } : c)));
    } catch (err: any) {
      alert(err.message || "Failed to toggle coupon status");
      fetchCoupons();
    }
  };

  const handleDeleteCoupon = async (couponId: string) => {
    try {
      await deleteCouponAction(storeId, userId, couponId);
      setCoupons((prev) => prev.filter((c) => c.id !== couponId));
    } catch (err: any) {
      alert(err.message || "Failed to delete coupon");
      fetchCoupons();
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <PageHeader
        title="Coupon Codes & Promo Vouchers"
        description="Configure promotional coupon codes, percentage/fixed discounts, minimum order thresholds, and enable/disable as required"
      >
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={fetchCoupons}
            disabled={isLoading}
            className="h-8 gap-1 text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </Button>

          <PermissionGate permission="coupons.create">
            <Button
              variant="emerald"
              size="sm"
              onClick={() => setCreateModalOpen(true)}
              className="gap-1 font-bold text-xs h-8"
            >
              <Plus className="h-4 w-4" /> Create Coupon Code
            </Button>
          </PermissionGate>
        </div>
      </PageHeader>

      <CouponDirectoryTable
        items={coupons}
        isLoading={isLoading}
        onToggleStatus={handleToggleStatus}
        onDelete={handleDeleteCoupon}
      />

      <CouponFormModal
        open={createModalOpen}
        onOpenChange={setCreateModalOpen}
        onSubmit={handleCreateCoupon}
        isLoading={isSubmitting}
      />
    </div>
  );
}

"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { CouponDirectoryTable } from "@/modules/promotions/components/CouponDirectoryTable";
import { CouponFormModal } from "@/modules/promotions/components/CouponFormModal";
import {
  listCouponsAction,
  createCouponAction,
} from "@/modules/promotions/actions/promotions.actions";
import { CouponListItem, CouponFormValues } from "@/types/promotions.types";
import { PermissionGate } from "@/components/auth/PermissionGate";

export default function CouponsDirectoryPage() {
  const storeId = "store_delhi_01";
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

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <PageHeader
        title="Coupon Codes & Promo Vouchers"
        description="Configure promotional coupon codes, percentage/fixed discounts, minimum order thresholds, and per-customer usage caps"
      >
        <PermissionGate permission="coupons.create">
          <Button variant="emerald" size="sm" onClick={() => setCreateModalOpen(true)} className="gap-1 font-bold text-xs">
            <Plus className="h-4 w-4" /> Create Coupon Code
          </Button>
        </PermissionGate>
      </PageHeader>

      <CouponDirectoryTable
        items={coupons}
        isLoading={isLoading}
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

"use client";

import * as React from "react";
import {
  Tag,
  PackageCheck,
  Sparkles,
  Wallet,
  Award,
  Plus,
  SlidersHorizontal,
  RefreshCw,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { CouponDirectoryTable } from "@/modules/promotions/components/CouponDirectoryTable";
import { CouponFormModal } from "@/modules/promotions/components/CouponFormModal";
import { DiscountDirectoryTable } from "@/modules/promotions/components/DiscountDirectoryTable";
import { DiscountFormModal } from "@/modules/promotions/components/DiscountFormModal";
import { ComboDirectoryTable } from "@/modules/promotions/components/ComboDirectoryTable";
import { ComboFormModal } from "@/modules/promotions/components/ComboFormModal";
import { OfferProgramsCard } from "@/modules/promotions/components/OfferProgramsCard";
import {
  listCouponsAction,
  createCouponAction,
  toggleCouponStatusAction,
  deleteCouponAction,
  listDiscountsAction,
  createDiscountAction,
  toggleDiscountStatusAction,
  deleteDiscountAction,
  listCombosAction,
  createComboAction,
  toggleComboStatusAction,
  deleteComboAction,
  getOfferProgramsSettingsAction,
  updateCashbackProgramAction,
  updateLoyaltyProgramAction,
} from "@/modules/promotions/actions/promotions.actions";
import {
  CouponListItem,
  CouponFormValues,
  DiscountListItem,
  DiscountFormValues,
  ComboListItem,
  ComboFormValues,
  OfferProgramsSettings,
  CashbackProgramConfig,
  LoyaltyProgramConfig,
} from "@/types/promotions.types";
import { PermissionGate } from "@/components/auth/PermissionGate";

export default function PromotionsHubPage() {
  const storeId = "cmsu2u68y0000r6yo5x12tu79";
  const userId = "usr_admin";

  const [activeTab, setActiveTab] = React.useState("coupons");

  // Data States
  const [coupons, setCoupons] = React.useState<CouponListItem[]>([]);
  const [discounts, setDiscounts] = React.useState<DiscountListItem[]>([]);
  const [combos, setCombos] = React.useState<ComboListItem[]>([]);
  const [programSettings, setProgramSettings] = React.useState<OfferProgramsSettings>({
    cashback: { isEnabled: true, percentage: 5, minOrderAmount: 500, maxCashbackPerOrder: 100 },
    loyalty: { isEnabled: true, pointsPerHundred: 1, redemptionRate: 10, minPointsToRedeem: 100 },
  });

  const [isLoading, setIsLoading] = React.useState(true);

  // Modal States
  const [couponModalOpen, setCouponModalOpen] = React.useState(false);
  const [discountModalOpen, setDiscountModalOpen] = React.useState(false);
  const [comboModalOpen, setComboModalOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // Load All Promotion Data
  const loadAllData = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const [cList, dList, cbList, pSettings] = await Promise.all([
        listCouponsAction(storeId),
        listDiscountsAction(storeId),
        listCombosAction(storeId),
        getOfferProgramsSettingsAction(storeId),
      ]);
      setCoupons(cList);
      setDiscounts(dList);
      setCombos(cbList);
      setProgramSettings(pSettings);
    } catch (_err) {
      // Ignored
    } finally {
      setIsLoading(false);
    }
  }, [storeId]);

  React.useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  // Coupon Handlers
  const handleCreateCoupon = async (values: CouponFormValues) => {
    setIsSubmitting(true);
    try {
      await createCouponAction(storeId, userId, values);
      setCouponModalOpen(false);
      loadAllData();
    } catch (err: any) {
      alert(err.message || "Failed to create coupon");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleCoupon = async (couponId: string, isActive: boolean) => {
    try {
      await toggleCouponStatusAction(storeId, userId, couponId, isActive);
      setCoupons((prev) => prev.map((c) => (c.id === couponId ? { ...c, isActive } : c)));
    } catch (err: any) {
      alert(err.message || "Failed to toggle coupon status");
      loadAllData();
    }
  };

  const handleDeleteCoupon = async (couponId: string) => {
    try {
      await deleteCouponAction(storeId, userId, couponId);
      setCoupons((prev) => prev.filter((c) => c.id !== couponId));
    } catch (err: any) {
      alert(err.message || "Failed to delete coupon");
      loadAllData();
    }
  };

  // Discount Handlers
  const handleCreateDiscount = async (values: DiscountFormValues) => {
    setIsSubmitting(true);
    try {
      await createDiscountAction(storeId, userId, values);
      setDiscountModalOpen(false);
      loadAllData();
    } catch (err: any) {
      alert(err.message || "Failed to create discount offer");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleDiscount = async (discountId: string, isActive: boolean) => {
    try {
      await toggleDiscountStatusAction(storeId, userId, discountId, isActive);
      setDiscounts((prev) => prev.map((d) => (d.id === discountId ? { ...d, isActive } : d)));
    } catch (err: any) {
      alert(err.message || "Failed to toggle discount offer status");
      loadAllData();
    }
  };

  const handleDeleteDiscount = async (discountId: string) => {
    try {
      await deleteDiscountAction(storeId, userId, discountId);
      setDiscounts((prev) => prev.filter((d) => d.id !== discountId));
    } catch (err: any) {
      alert(err.message || "Failed to delete discount offer");
      loadAllData();
    }
  };

  // Combo Handlers
  const handleCreateCombo = async (values: ComboFormValues) => {
    setIsSubmitting(true);
    try {
      await createComboAction(storeId, userId, values);
      setComboModalOpen(false);
      loadAllData();
    } catch (err: any) {
      alert(err.message || "Failed to create combo bundle");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleCombo = async (comboId: string, isActive: boolean) => {
    try {
      await toggleComboStatusAction(storeId, userId, comboId, isActive);
      setCombos((prev) => prev.map((c) => (c.id === comboId ? { ...c, isActive } : c)));
    } catch (err: any) {
      alert(err.message || "Failed to toggle combo status");
      loadAllData();
    }
  };

  const handleDeleteCombo = async (comboId: string) => {
    try {
      await deleteComboAction(storeId, userId, comboId);
      setCombos((prev) => prev.filter((c) => c.id !== comboId));
    } catch (err: any) {
      alert(err.message || "Failed to delete combo bundle");
      loadAllData();
    }
  };

  // Settings Handlers
  const handleSaveCashback = async (config: Partial<CashbackProgramConfig>) => {
    try {
      const updated = await updateCashbackProgramAction(storeId, userId, config);
      setProgramSettings((prev) => ({ ...prev, cashback: updated }));
    } catch (err: any) {
      alert(err.message || "Failed to update cashback program settings");
    }
  };

  const handleSaveLoyalty = async (config: Partial<LoyaltyProgramConfig>) => {
    try {
      const updated = await updateLoyaltyProgramAction(storeId, userId, config);
      setProgramSettings((prev) => ({ ...prev, loyalty: updated }));
    } catch (err: any) {
      alert(err.message || "Failed to update loyalty rewards program settings");
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <PageHeader
        title="Promotions, Offers & Loyalty Command Center"
        description="Unified management hub to create, monitor, and enable or disable coupons, storewide discounts, combo bundles, cashback programs, and loyalty points."
      >
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={loadAllData}
            disabled={isLoading}
            className="h-8 gap-1 text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </Button>

          {activeTab === "coupons" && (
            <PermissionGate permission="coupons.create">
              <Button
                variant="emerald"
                size="sm"
                onClick={() => setCouponModalOpen(true)}
                className="gap-1 font-bold text-xs h-8"
              >
                <Plus className="h-4 w-4" /> Create Coupon
              </Button>
            </PermissionGate>
          )}

          {activeTab === "discounts" && (
            <PermissionGate permission="discounts.create">
              <Button
                variant="emerald"
                size="sm"
                onClick={() => setDiscountModalOpen(true)}
                className="gap-1 font-bold text-xs h-8"
              >
                <Plus className="h-4 w-4" /> Create Discount Offer
              </Button>
            </PermissionGate>
          )}

          {activeTab === "combos" && (
            <PermissionGate permission="combos.create">
              <Button
                variant="emerald"
                size="sm"
                onClick={() => setComboModalOpen(true)}
                className="gap-1 font-bold text-xs h-8"
              >
                <Plus className="h-4 w-4" /> Create Combo Bundle
              </Button>
            </PermissionGate>
          )}
        </div>
      </PageHeader>

      {/* KPI Overview Summary Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-card p-4 rounded-xl border shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Active Coupons</span>
            <Tag className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-foreground">
            {coupons.filter((c) => c.isActive).length}{" "}
            <span className="text-xs font-normal text-muted-foreground">/ {coupons.length}</span>
          </p>
        </div>

        <div className="bg-card p-4 rounded-xl border shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Active Discounts</span>
            <Sparkles className="h-4 w-4 text-amber-500" />
          </div>
          <p className="text-2xl font-black text-foreground">
            {discounts.filter((d) => d.isActive).length}{" "}
            <span className="text-xs font-normal text-muted-foreground">/ {discounts.length}</span>
          </p>
        </div>

        <div className="bg-card p-4 rounded-xl border shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Combo Bundles</span>
            <PackageCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-foreground">
            {combos.filter((c) => c.isActive).length}{" "}
            <span className="text-xs font-normal text-muted-foreground">/ {combos.length}</span>
          </p>
        </div>

        <div className="bg-card p-4 rounded-xl border shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Cashback & Loyalty</span>
            <Wallet className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-sm font-black text-foreground flex items-center gap-1.5 pt-1">
            <span
              className={`inline-block h-2 w-2 rounded-full ${
                programSettings.cashback.isEnabled ? "bg-emerald-500" : "bg-slate-300"
              }`}
            />
            <span>CB: {programSettings.cashback.isEnabled ? "ON" : "OFF"}</span>
            <span className="text-muted-foreground">•</span>
            <span
              className={`inline-block h-2 w-2 rounded-full ${
                programSettings.loyalty.isEnabled ? "bg-amber-500" : "bg-slate-300"
              }`}
            />
            <span>Pts: {programSettings.loyalty.isEnabled ? "ON" : "OFF"}</span>
          </p>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="bg-muted/60 p-1 rounded-xl">
          <TabsTrigger value="coupons" className="text-xs font-bold gap-1.5 rounded-lg">
            <Tag className="h-3.5 w-3.5" />
            <span>Coupon Vouchers ({coupons.length})</span>
          </TabsTrigger>
          <TabsTrigger value="discounts" className="text-xs font-bold gap-1.5 rounded-lg">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Discounts & Special Offers ({discounts.length})</span>
          </TabsTrigger>
          <TabsTrigger value="combos" className="text-xs font-bold gap-1.5 rounded-lg">
            <PackageCheck className="h-3.5 w-3.5" />
            <span>Combo Bundles ({combos.length})</span>
          </TabsTrigger>
          <TabsTrigger value="programs" className="text-xs font-bold gap-1.5 rounded-lg">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Cashback & Loyalty Controls</span>
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Coupons */}
        <TabsContent value="coupons" className="space-y-4 pt-2">
          <CouponDirectoryTable
            items={coupons}
            isLoading={isLoading}
            onToggleStatus={handleToggleCoupon}
            onDelete={handleDeleteCoupon}
          />
        </TabsContent>

        {/* Tab 2: Discounts */}
        <TabsContent value="discounts" className="space-y-4 pt-2">
          <DiscountDirectoryTable
            items={discounts}
            isLoading={isLoading}
            onToggleStatus={handleToggleDiscount}
            onDelete={handleDeleteDiscount}
          />
        </TabsContent>

        {/* Tab 3: Combos */}
        <TabsContent value="combos" className="space-y-4 pt-2">
          <ComboDirectoryTable
            items={combos}
            isLoading={isLoading}
            onToggleStatus={handleToggleCombo}
            onDelete={handleDeleteCombo}
          />
        </TabsContent>

        {/* Tab 4: Cashback & Loyalty Controls */}
        <TabsContent value="programs" className="space-y-4 pt-2">
          <OfferProgramsCard
            initialSettings={programSettings}
            onSaveCashback={handleSaveCashback}
            onSaveLoyalty={handleSaveLoyalty}
          />
        </TabsContent>
      </Tabs>

      {/* Modals */}
      <CouponFormModal
        open={couponModalOpen}
        onOpenChange={setCouponModalOpen}
        onSubmit={handleCreateCoupon}
        isLoading={isSubmitting}
      />

      <DiscountFormModal
        open={discountModalOpen}
        onOpenChange={setDiscountModalOpen}
        onSubmit={handleCreateDiscount}
        isLoading={isSubmitting}
      />

      <ComboFormModal
        open={comboModalOpen}
        onOpenChange={setComboModalOpen}
        onSubmit={handleCreateCombo}
        isLoading={isSubmitting}
      />
    </div>
  );
}

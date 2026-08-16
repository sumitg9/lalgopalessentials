"use client";

import * as React from "react";
import { Wallet, Award, Save, Check, Loader2, Sparkles, AlertCircle, Info } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { OfferProgramsSettings, CashbackProgramConfig, LoyaltyProgramConfig } from "@/types/promotions.types";

interface OfferProgramsCardProps {
  initialSettings: OfferProgramsSettings;
  onSaveCashback: (config: Partial<CashbackProgramConfig>) => Promise<void>;
  onSaveLoyalty: (config: Partial<LoyaltyProgramConfig>) => Promise<void>;
}

export function OfferProgramsCard({
  initialSettings,
  onSaveCashback,
  onSaveLoyalty,
}: OfferProgramsCardProps) {
  // Cashback Local State
  const [cashbackEnabled, setCashbackEnabled] = React.useState(initialSettings.cashback.isEnabled);
  const [cashbackPercent, setCashbackPercent] = React.useState(initialSettings.cashback.percentage);
  const [cashbackMinOrder, setCashbackMinOrder] = React.useState(initialSettings.cashback.minOrderAmount);
  const [cashbackMaxCap, setCashbackMaxCap] = React.useState(initialSettings.cashback.maxCashbackPerOrder);
  const [isSavingCashback, setIsSavingCashback] = React.useState(false);
  const [cashbackSavedSuccess, setCashbackSavedSuccess] = React.useState(false);

  // Loyalty Local State
  const [loyaltyEnabled, setLoyaltyEnabled] = React.useState(initialSettings.loyalty.isEnabled);
  const [pointsPerHundred, setPointsPerHundred] = React.useState(initialSettings.loyalty.pointsPerHundred);
  const [redemptionRate, setRedemptionRate] = React.useState(initialSettings.loyalty.redemptionRate);
  const [minPointsToRedeem, setMinPointsToRedeem] = React.useState(initialSettings.loyalty.minPointsToRedeem);
  const [isSavingLoyalty, setIsSavingLoyalty] = React.useState(false);
  const [loyaltySavedSuccess, setLoyaltySavedSuccess] = React.useState(false);

  // Sync with initialSettings if props change
  React.useEffect(() => {
    setCashbackEnabled(initialSettings.cashback.isEnabled);
    setCashbackPercent(initialSettings.cashback.percentage);
    setCashbackMinOrder(initialSettings.cashback.minOrderAmount);
    setCashbackMaxCap(initialSettings.cashback.maxCashbackPerOrder);

    setLoyaltyEnabled(initialSettings.loyalty.isEnabled);
    setPointsPerHundred(initialSettings.loyalty.pointsPerHundred);
    setRedemptionRate(initialSettings.loyalty.redemptionRate);
    setMinPointsToRedeem(initialSettings.loyalty.minPointsToRedeem);
  }, [initialSettings]);

  const handleSaveCashback = async () => {
    setIsSavingCashback(true);
    try {
      await onSaveCashback({
        isEnabled: cashbackEnabled,
        percentage: Number(cashbackPercent),
        minOrderAmount: Number(cashbackMinOrder),
        maxCashbackPerOrder: Number(cashbackMaxCap),
      });
      setCashbackSavedSuccess(true);
      setTimeout(() => setCashbackSavedSuccess(false), 2500);
    } finally {
      setIsSavingCashback(false);
    }
  };

  const handleSaveLoyalty = async () => {
    setIsSavingLoyalty(true);
    try {
      await onSaveLoyalty({
        isEnabled: loyaltyEnabled,
        pointsPerHundred: Number(pointsPerHundred),
        redemptionRate: Number(redemptionRate),
        minPointsToRedeem: Number(minPointsToRedeem),
      });
      setLoyaltySavedSuccess(true);
      setTimeout(() => setLoyaltySavedSuccess(false), 2500);
    } finally {
      setIsSavingLoyalty(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* 1. STOREWIDE CASHBACK PROGRAM */}
      <Card className="border shadow-xs overflow-hidden">
        <CardHeader className="bg-emerald-50/50 border-b border-emerald-100 pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="h-10 w-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-xs">
                <Wallet className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-base font-bold text-slate-900">
                  Storewide Cashback Wallet Program
                </CardTitle>
                <CardDescription className="text-xs text-slate-500">
                  Automatic customer wallet credits on eligible storefront orders
                </CardDescription>
              </div>
            </div>

            {/* Quick Enable/Disable Switch */}
            <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-2xs">
              <Switch
                checked={cashbackEnabled}
                onCheckedChange={setCashbackEnabled}
                title={cashbackEnabled ? "Disable Cashback Program" : "Enable Cashback Program"}
              />
              <span className={`text-xs font-black ${cashbackEnabled ? "text-emerald-700" : "text-slate-400"}`}>
                {cashbackEnabled ? "ENABLED" : "DISABLED"}
              </span>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Cashback Rate (%)</label>
              <Input
                type="number"
                min={0.1}
                max={50}
                step={0.5}
                value={cashbackPercent}
                onChange={(e) => setCashbackPercent(Number(e.target.value))}
                disabled={!cashbackEnabled}
                className="text-xs h-9 font-mono"
              />
              <span className="text-[10px] text-slate-400">e.g. 5% of order total</span>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Min Order (₹)</label>
              <Input
                type="number"
                min={0}
                step={50}
                value={cashbackMinOrder}
                onChange={(e) => setCashbackMinOrder(Number(e.target.value))}
                disabled={!cashbackEnabled}
                className="text-xs h-9 font-mono"
              />
              <span className="text-[10px] text-slate-400">Min spent to qualify</span>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Max Cap per Order (₹)</label>
              <Input
                type="number"
                min={1}
                step={10}
                value={cashbackMaxCap}
                onChange={(e) => setCashbackMaxCap(Number(e.target.value))}
                disabled={!cashbackEnabled}
                className="text-xs h-9 font-mono"
              />
              <span className="text-[10px] text-slate-400">Maximum limit per order</span>
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600 flex items-start gap-2">
            <Info className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              {cashbackEnabled
                ? `Customers earn ${cashbackPercent}% cashback on orders above ₹${cashbackMinOrder} (capped at ₹${cashbackMaxCap}). Cashback is instantly credited to their account upon order confirmation.`
                : "The cashback program is currently disabled. No cashback will be calculated or credited to customer wallets."}
            </span>
          </div>

          <div className="flex items-center justify-end pt-2">
            <Button
              type="button"
              variant="emerald"
              size="sm"
              onClick={handleSaveCashback}
              disabled={isSavingCashback}
              className="font-bold text-xs gap-1.5"
            >
              {isSavingCashback ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : cashbackSavedSuccess ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Saved!</span>
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" />
                  <span>Save Cashback Settings</span>
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 2. LOYALTY REWARDS POINTS PROGRAM */}
      <Card className="border shadow-xs overflow-hidden">
        <CardHeader className="bg-amber-50/50 border-b border-amber-100 pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="h-10 w-10 rounded-xl bg-amber-600 flex items-center justify-center text-white shadow-xs">
                <Award className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-base font-bold text-slate-900">
                  Loyalty Rewards Points Program
                </CardTitle>
                <CardDescription className="text-xs text-slate-500">
                  Customer point accumulation, tier multipliers & checkout redemptions
                </CardDescription>
              </div>
            </div>

            {/* Quick Enable/Disable Switch */}
            <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-2xs">
              <Switch
                checked={loyaltyEnabled}
                onCheckedChange={setLoyaltyEnabled}
                title={loyaltyEnabled ? "Disable Loyalty Program" : "Enable Loyalty Program"}
              />
              <span className={`text-xs font-black ${loyaltyEnabled ? "text-amber-700" : "text-slate-400"}`}>
                {loyaltyEnabled ? "ENABLED" : "DISABLED"}
              </span>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Points per ₹100</label>
              <Input
                type="number"
                min={0.1}
                max={10}
                step={0.5}
                value={pointsPerHundred}
                onChange={(e) => setPointsPerHundred(Number(e.target.value))}
                disabled={!loyaltyEnabled}
                className="text-xs h-9 font-mono"
              />
              <span className="text-[10px] text-slate-400">Base points per ₹100 spent</span>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Redemption Rate (₹/100pts)</label>
              <Input
                type="number"
                min={1}
                step={1}
                value={redemptionRate}
                onChange={(e) => setRedemptionRate(Number(e.target.value))}
                disabled={!loyaltyEnabled}
                className="text-xs h-9 font-mono"
              />
              <span className="text-[10px] text-slate-400">Discount per 100 points</span>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Min Points to Redeem</label>
              <Input
                type="number"
                min={10}
                step={10}
                value={minPointsToRedeem}
                onChange={(e) => setMinPointsToRedeem(Number(e.target.value))}
                disabled={!loyaltyEnabled}
                className="text-xs h-9 font-mono"
              />
              <span className="text-[10px] text-slate-400">Min points balance threshold</span>
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600 flex items-start gap-2">
            <Info className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              {loyaltyEnabled
                ? `Customers earn ${pointsPerHundred} points per ₹100 spent. Customers can redeem points at ₹${redemptionRate} off per 100 points once they reach ${minPointsToRedeem} points.`
                : "The loyalty rewards program is currently disabled. No reward points will be issued or redeemed."}
            </span>
          </div>

          <div className="flex items-center justify-end pt-2">
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={handleSaveLoyalty}
              disabled={isSavingLoyalty}
              className="font-bold text-xs gap-1.5 bg-amber-600 hover:bg-amber-700 text-white"
            >
              {isSavingLoyalty ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : loyaltySavedSuccess ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Saved!</span>
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" />
                  <span>Save Loyalty Settings</span>
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

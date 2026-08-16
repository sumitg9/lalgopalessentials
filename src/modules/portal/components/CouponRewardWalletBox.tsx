"use client";

import * as React from "react";
import { Tag, Sparkles, Wallet, Check, X, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AvailableCoupon {
  code: string;
  type: string;
  value: number;
  minPurchase: number;
  maxDiscount?: number | null;
  description?: string | null;
}

interface CouponRewardWalletBoxProps {
  availableCoupons: AvailableCoupon[];
  appliedCouponCode: string;
  onApplyCoupon: (code: string) => void;
  onRemoveCoupon: () => void;
  rewardPointsAvailable: number;
  pointsToRedeem: number;
  onPointsChange: (points: number) => void;
  cashbackBalanceAvailable: number;
  cashbackToRedeem: number;
  onCashbackChange: (cashback: number) => void;
}

export function CouponRewardWalletBox({
  availableCoupons,
  appliedCouponCode,
  onApplyCoupon,
  onRemoveCoupon,
  rewardPointsAvailable,
  pointsToRedeem,
  onPointsChange,
  cashbackBalanceAvailable,
  cashbackToRedeem,
  onCashbackChange,
}: CouponRewardWalletBoxProps) {
  const [couponInput, setCouponInput] = React.useState("");

  const handleApplyClick = (codeToApply?: string) => {
    const code = (codeToApply || couponInput).trim().toUpperCase();
    if (code) {
      onApplyCoupon(code);
      setCouponInput("");
    }
  };

  const maxRedeemablePoints = Math.floor(rewardPointsAvailable / 100) * 100;
  const isRedeemingPoints = pointsToRedeem > 0;
  const isRedeemingCashback = cashbackToRedeem > 0;

  return (
    <div className="space-y-4 rounded-2xl bg-white border border-slate-200 p-5 text-slate-900 shadow-xs">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Tag className="h-4 w-4 text-emerald-600" />
          <span>Coupons & Wallet Rewards</span>
        </h3>
        <span className="text-[11px] text-slate-500">Save extra on this order</span>
      </div>

      {/* 1. Coupon Section */}
      <div className="space-y-2.5">
        <label className="text-xs font-bold text-slate-700 block">Apply Store Promo Code</label>
        {appliedCouponCode ? (
          <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800">
            <div className="flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-600" />
              <span className="text-xs font-mono font-bold tracking-wider">{appliedCouponCode} APPLIED</span>
            </div>
            <button
              type="button"
              onClick={onRemoveCoupon}
              className="text-xs text-rose-600 hover:text-rose-700 flex items-center gap-1 font-semibold"
            >
              <X className="h-3.5 w-3.5" /> Remove
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
              placeholder="ENTER PROMO CODE"
              className="flex-1 h-10 rounded-xl bg-slate-50 border border-slate-300 px-3 text-xs font-mono font-bold text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none uppercase"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleApplyClick()}
              disabled={!couponInput.trim()}
              className="h-10 px-4 rounded-xl text-xs font-bold border-slate-300 bg-white text-emerald-700 hover:bg-slate-50 shadow-xs"
            >
              Apply
            </Button>
          </div>
        )}

        {/* Available coupon chips */}
        {!appliedCouponCode && availableCoupons.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {availableCoupons.map((c) => (
              <button
                key={c.code}
                type="button"
                onClick={() => handleApplyClick(c.code)}
                className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-700 hover:border-emerald-500 hover:text-emerald-700 transition-colors flex items-center gap-1"
              >
                <Tag className="h-3 w-3 text-emerald-600" />
                <span className="font-mono font-bold">{c.code}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 2. Rewards Points Redemption (100 pts = ₹10) */}
      <div className="pt-3 border-t border-slate-200 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-500" />
            <div>
              <span className="text-xs font-bold text-slate-900">Loyalty Reward Points</span>
              <p className="text-[11px] text-slate-500">
                You have <strong>{rewardPointsAvailable} pts</strong> (100 pts = ₹10 off)
              </p>
            </div>
          </div>

          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              disabled={maxRedeemablePoints < 100}
              checked={isRedeemingPoints}
              onChange={(e) => onPointsChange(e.target.checked ? maxRedeemablePoints : 0)}
              className="sr-only peer"
            />
            <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
          </label>
        </div>

        {isRedeemingPoints && (
          <p className="text-[11px] text-emerald-800 font-bold bg-emerald-50 p-2 rounded-lg border border-emerald-200">
            Redeeming {pointsToRedeem} points for ₹{((pointsToRedeem / 100) * 10).toFixed(2)} discount!
          </p>
        )}
      </div>

      {/* 3. Cashback Wallet Balance Redemption */}
      <div className="pt-3 border-t border-slate-200 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-emerald-600" />
            <div>
              <span className="text-xs font-bold text-slate-900">Cashback Wallet</span>
              <p className="text-[11px] text-slate-500">
                Available Balance: <strong>₹{cashbackBalanceAvailable.toFixed(2)}</strong>
              </p>
            </div>
          </div>

          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              disabled={cashbackBalanceAvailable <= 0}
              checked={isRedeemingCashback}
              onChange={(e) => onCashbackChange(e.target.checked ? cashbackBalanceAvailable : 0)}
              className="sr-only peer"
            />
            <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
          </label>
        </div>

        {isRedeemingCashback && (
          <p className="text-[11px] text-emerald-800 font-bold bg-emerald-50 p-2 rounded-lg border border-emerald-200">
            Using ₹{cashbackToRedeem.toFixed(2)} from cashback wallet balance!
          </p>
        )}
      </div>
    </div>
  );
}

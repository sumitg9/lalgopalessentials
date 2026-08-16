"use client";

import * as React from "react";
import { ShoppingBag, ArrowRight, ShieldCheck, Truck, Sparkles, Tag, Wallet, Loader2 } from "lucide-react";
import { PortalCheckoutCalculationResult } from "@/types/portal.types";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface CheckoutReviewBoxProps {
  calculation: PortalCheckoutCalculationResult;
  isPlacingOrder: boolean;
  onPlaceOrder: () => void;
  canPlaceOrder: boolean;
}

export function CheckoutReviewBox({
  calculation,
  isPlacingOrder,
  onPlaceOrder,
  canPlaceOrder,
}: CheckoutReviewBoxProps) {
  const totalSavings =
    calculation.couponDiscount + calculation.rewardDiscount + calculation.cashbackRedeemed;

  return (
    <Card className="rounded-3xl border border-slate-200 bg-white text-slate-900 shadow-xs sticky top-20">
      <CardHeader className="border-b border-slate-200 pb-4">
        <CardTitle className="text-base font-bold flex items-center gap-2 text-slate-900">
          <ShoppingBag className="h-5 w-5 text-emerald-600" />
          <span>Payment Breakdown</span>
        </CardTitle>
      </CardHeader>

      <CardContent className="p-6 space-y-4">
        {/* Calculation Lines */}
        <div className="space-y-2 text-xs">
          <div className="flex justify-between text-slate-700">
            <span>Items Subtotal</span>
            <span className="font-mono font-bold text-slate-900">₹{calculation.subtotal.toFixed(2)}</span>
          </div>

          {calculation.couponDiscount > 0 && (
            <div className="flex justify-between text-emerald-700 font-medium">
              <span className="flex items-center gap-1">
                <Tag className="h-3 w-3" /> Coupon ({calculation.couponApplied?.code})
              </span>
              <span className="font-mono">-₹{calculation.couponDiscount.toFixed(2)}</span>
            </div>
          )}

          {calculation.rewardDiscount > 0 && (
            <div className="flex justify-between text-amber-700 font-medium">
              <span className="flex items-center gap-1">
                <Sparkles className="h-3 w-3" /> Reward Points ({calculation.rewardPointsRedeemed} pts)
              </span>
              <span className="font-mono">-₹{calculation.rewardDiscount.toFixed(2)}</span>
            </div>
          )}

          {calculation.cashbackRedeemed > 0 && (
            <div className="flex justify-between text-emerald-700 font-medium">
              <span className="flex items-center gap-1">
                <Wallet className="h-3 w-3" /> Cashback Wallet Used
              </span>
              <span className="font-mono">-₹{calculation.cashbackRedeemed.toFixed(2)}</span>
            </div>
          )}

          <div className="flex justify-between text-slate-500">
            <span>Delivery Fee</span>
            <span className="font-mono text-slate-700">
              {calculation.deliveryFee === 0 ? (
                <strong className="text-emerald-700">FREE</strong>
              ) : (
                `₹${calculation.deliveryFee.toFixed(2)}`
              )}
            </span>
          </div>

          {calculation.roundOff !== 0 && (
            <div className="flex justify-between text-slate-400 text-[11px]">
              <span>Round Off</span>
              <span className="font-mono">₹{calculation.roundOff.toFixed(2)}</span>
            </div>
          )}
        </div>

        {/* Final Amount */}
        <div className="border-t border-slate-200 pt-4 flex items-baseline justify-between">
          <div>
            <span className="text-xs text-slate-500 block font-semibold uppercase tracking-wider">Final Payable</span>
            {totalSavings > 0 && (
              <span className="text-[11px] font-bold text-emerald-700">Total Savings: ₹{totalSavings.toFixed(2)}</span>
            )}
          </div>
          <span className="text-2xl sm:text-3xl font-black text-slate-900">₹{calculation.finalTotal.toFixed(2)}</span>
        </div>

        {/* Potential Points & Cashback */}
        <div className="rounded-xl bg-slate-50 p-3 border border-slate-200 space-y-1 text-xs">
          <p className="font-semibold text-slate-800 flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" /> You will earn on this order:
          </p>
          <div className="flex items-center gap-3 text-[11px] text-slate-600">
            <span>
              ⭐ <strong className="text-amber-700">+{calculation.potentialPointsToEarn}</strong> Reward Points
            </span>
            <span>•</span>
            <span>
              💰 <strong className="text-emerald-700">+₹{calculation.potentialCashbackToEarn}</strong> Cashback
            </span>
          </div>
        </div>

        {!calculation.isValid && calculation.validationErrors.length > 0 && (
          <div className="rounded-xl bg-rose-50 p-3 border border-rose-200 text-xs text-rose-700 space-y-1">
            {calculation.validationErrors.map((err, idx) => (
              <p key={idx}>• {err}</p>
            ))}
          </div>
        )}
      </CardContent>

      <CardFooter className="p-6 pt-0">
        <Button
          variant="emerald"
          disabled={!canPlaceOrder || !calculation.isValid || isPlacingOrder}
          onClick={onPlaceOrder}
          className="w-full h-12 rounded-2xl text-sm font-bold gap-2 shadow-xs text-white"
        >
          {isPlacingOrder ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              <span>Placing Order Securely...</span>
            </>
          ) : (
            <>
              <span>Place Order (₹{calculation.finalTotal.toFixed(2)})</span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>
      </CardFooter>
    </Card>
  );
}

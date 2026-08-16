"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ShoppingBag, ShieldCheck, Truck, Sparkles, Tag } from "lucide-react";
import { CartDto } from "@/types/portal.types";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface CartSummaryBoxProps {
  cart: CartDto;
}

export function CartSummaryBox({ cart }: CartSummaryBoxProps) {
  const hasUnavailableItems = cart.items.some((i) => !i.isAvailable);

  const totalMrp = cart.items.reduce((sum, i) => sum + i.mrp * i.quantity, 0);
  const totalSavings = totalMrp > cart.subtotal ? totalMrp - cart.subtotal : 0;
  const isFreeDeliveryEligible = cart.subtotal >= 500;
  const amountNeededForFreeDelivery = Math.max(0, 500 - cart.subtotal);

  return (
    <Card className="rounded-3xl border border-slate-200 bg-white text-slate-900 shadow-xs sticky top-20">
      <CardHeader className="border-b border-slate-200 pb-4">
        <CardTitle className="text-base font-bold flex items-center gap-2 text-slate-900">
          <ShoppingBag className="h-5 w-5 text-emerald-600" />
          <span>Order Summary</span>
        </CardTitle>
      </CardHeader>

      <CardContent className="p-6 space-y-4">
        {/* Free Delivery Bar */}
        <div className="rounded-xl bg-slate-50 p-3 border border-slate-200 space-y-1.5 text-xs">
          <div className="flex items-center gap-2 text-emerald-800 font-semibold">
            <Truck className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>
              {isFreeDeliveryEligible
                ? "🎉 You unlocked FREE Home Delivery in Siliguri!"
                : `Add ₹${amountNeededForFreeDelivery.toFixed(2)} more for FREE Delivery`}
            </span>
          </div>
          <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-600 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, (cart.subtotal / 500) * 100)}%` }}
            />
          </div>
        </div>

        {/* Calculation Lines */}
        <div className="space-y-2 text-xs">
          <div className="flex justify-between text-slate-700">
            <span>Item Subtotal ({cart.totalQuantity} items)</span>
            <span className="font-mono font-bold text-slate-900">₹{cart.subtotal.toFixed(2)}</span>
          </div>

          {totalSavings > 0 && (
            <div className="flex justify-between text-emerald-700 font-medium">
              <span>Catalog Discount Savings</span>
              <span className="font-mono">-₹{totalSavings.toFixed(2)}</span>
            </div>
          )}

          <div className="flex justify-between text-slate-500">
            <span>Estimated Delivery Fee</span>
            <span className="font-mono text-slate-700">
              {isFreeDeliveryEligible ? <strong className="text-emerald-700">FREE</strong> : "Calculated at checkout"}
            </span>
          </div>

          <div className="flex justify-between text-slate-500">
            <span>Taxes & GST</span>
            <span className="font-mono text-slate-700">Included in Price</span>
          </div>
        </div>

        {/* Final Total */}
        <div className="border-t border-slate-200 pt-4 flex items-baseline justify-between">
          <div>
            <span className="text-xs text-slate-500 block font-semibold uppercase tracking-wider">Estimated Total</span>
            <p className="text-[10px] text-slate-400">Coupons & wallet applied at next step</p>
          </div>
          <span className="text-2xl font-black text-slate-900">₹{cart.subtotal.toFixed(2)}</span>
        </div>

        {hasUnavailableItems && (
          <div className="rounded-xl bg-amber-50 p-3 border border-amber-200 text-xs text-amber-800">
            Some items in your cart are currently out of stock. Please adjust quantities before checkout.
          </div>
        )}
      </CardContent>

      <CardFooter className="p-6 pt-0">
        <Link href="/checkout" className="w-full">
          <Button
            variant="emerald"
            disabled={cart.itemCount === 0 || hasUnavailableItems}
            className="w-full h-12 rounded-2xl text-sm font-bold gap-2 shadow-xs text-white"
          >
            <span>Proceed to Checkout</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </CardFooter>
    </Card>
  );
}

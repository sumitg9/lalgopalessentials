"use client";

import * as React from "react";
import Link from "next/link";
import { Sparkles, ShoppingBag, MapPin, Tag, Award, Phone } from "lucide-react";
import { CustomerProfileDto } from "@/types/portal.types";
import { Button } from "@/components/ui/button";

interface CustomerWelcomeBannerProps {
  customer: CustomerProfileDto;
  tier: "SILVER" | "GOLD" | "PLATINUM";
  pointsBalance: number;
}

export function CustomerWelcomeBanner({ customer, tier, pointsBalance }: CustomerWelcomeBannerProps) {
  // Time-of-day greeting
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good Morning" : hour < 18 ? "Good Afternoon" : "Good Evening";

  const tierColors = {
    SILVER: "bg-slate-100 text-slate-700 border-slate-300",
    GOLD: "bg-amber-100 text-amber-800 border-amber-300",
    PLATINUM: "bg-indigo-100 text-indigo-800 border-indigo-300",
  };

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-600 p-6 md:p-8 text-white shadow-md">
      {/* Background Decorative Glow */}
      <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-white/10 blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-emerald-100 tracking-wide uppercase">
              {greeting}
            </span>
            <span className="h-1 w-1 rounded-full bg-emerald-200" />
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border shadow-xs ${tierColors[tier]}`}>
              {tier} MEMBER
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Welcome back, {customer.name}!
          </h1>

          <div className="flex flex-wrap items-center gap-4 text-xs text-emerald-50 pt-1">
            {customer.customerCode && (
              <span className="font-mono bg-white/15 px-2.5 py-1 rounded-lg border border-white/20 text-white">
                Customer ID: <strong className="text-emerald-100">{customer.customerCode}</strong>
              </span>
            )}
            <span className="flex items-center gap-1.5 text-emerald-100">
              <MapPin className="h-3.5 w-3.5 text-emerald-200" />
              <span>South Deshbandhu Para, Siliguri</span>
            </span>
            <span className="flex items-center gap-1.5 text-emerald-100">
              <Phone className="h-3.5 w-3.5 text-emerald-200" />
              <span>Support: 9832017554</span>
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/shop">
            <Button className="bg-white hover:bg-slate-50 text-emerald-800 gap-2 shadow-sm text-xs font-bold h-10 px-5 border-0">
              <ShoppingBag className="h-4 w-4 text-emerald-700" /> Start Shopping
            </Button>
          </Link>
          <Link href="/account/coupons">
            <Button variant="outline" className="border-white/30 bg-white/10 hover:bg-white/20 text-white text-xs gap-1.5 h-10 px-4">
              <Tag className="h-3.5 w-3.5 text-emerald-200" /> View Offers
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

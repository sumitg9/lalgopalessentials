"use client";

import * as React from "react";
import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Tag, PackageCheck, Sparkles } from "lucide-react";

export default function PromotionsPage() {
  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <PageHeader
        title="Promotions & Offer Rules Engine"
        description="Manage store promotional campaigns, Buy X Get Y offers, percentage & fixed amount discounts, and category offers"
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link href="/coupons" className="group">
          <div className="bg-card p-6 rounded-xl border hover:border-emerald-500/50 transition-all space-y-3 shadow-2xs group-hover:shadow-md">
            <div className="h-10 w-10 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold">
              <Tag className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-foreground group-hover:text-emerald-600 transition-colors">
                Coupon Codes Management
              </h3>
              <p className="text-xs text-muted-foreground mt-1">
                Configure percentage and fixed amount coupon codes, minimum order thresholds, expiry dates, and usage limit caps.
              </p>
            </div>
            <Button variant="outline" size="sm" className="w-full text-xs font-bold gap-1 text-emerald-600">
              Manage Coupons →
            </Button>
          </div>
        </Link>

        <Link href="/combos" className="group">
          <div className="bg-card p-6 rounded-xl border hover:border-emerald-500/50 transition-all space-y-3 shadow-2xs group-hover:shadow-md">
            <div className="h-10 w-10 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold">
              <PackageCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-foreground group-hover:text-emerald-600 transition-colors">
                Combo Price Bundles
              </h3>
              <p className="text-xs text-muted-foreground mt-1">
                Create fixed-price product bundles (e.g. Bread + Butter + Jam) with automatic inventory decrementing.
              </p>
            </div>
            <Button variant="outline" size="sm" className="w-full text-xs font-bold gap-1 text-emerald-600">
              Manage Combos →
            </Button>
          </div>
        </Link>

        <div className="bg-card p-6 rounded-xl border space-y-3">
          <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center font-bold">
            <Sparkles className="h-5 w-5 text-muted-foreground" />
          </div>
          <div>
            <h3 className="font-bold text-base text-foreground">Buy X Get Y & Category Discounts</h3>
            <p className="text-xs text-muted-foreground mt-1">
              Active promotional rules are automatically evaluated server-side during POS checkout by the central PromotionEngine.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

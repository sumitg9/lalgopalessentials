"use client";

import * as React from "react";
import Link from "next/link";
import {
  Award,
  Sparkles,
  TrendingUp,
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  HelpCircle,
  ShoppingBag,
  Loader2,
  AlertCircle,
  ExternalLink,
  ChevronRight,
} from "lucide-react";
import { getCustomerRewardsDashboardAction } from "@/modules/portal/actions/customer-rewards.actions";
import { RewardsDashboardDto } from "@/modules/portal/services/customer-rewards.service";
import { Button } from "@/components/ui/button";

export default function CustomerRewardsPage() {
  const [data, setData] = React.useState<RewardsDashboardDto | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [activeFilter, setActiveFilter] = React.useState<"ALL" | "EARN" | "REDEEM">("ALL");

  const loadData = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await getCustomerRewardsDashboardAction();
      if (res.success && res.data) {
        setData(res.data);
      } else {
        setError(res.error || "Failed to load rewards details");
      }
    } catch (_err) {
      setError("Network error while loading rewards dashboard");
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  if (isLoading) {
    return (
      <div className="p-20 text-center text-slate-900">
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-emerald-600 mb-3" />
        <p className="text-xs font-semibold text-slate-500">Loading your loyalty points and rewards...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-xl mx-auto text-center p-12 rounded-3xl border border-slate-200 bg-white text-slate-900 space-y-4 shadow-xs">
        <AlertCircle className="mx-auto h-12 w-12 text-rose-600" />
        <h3 className="text-base font-bold text-slate-900">Unable to Load Rewards</h3>
        <p className="text-xs text-slate-500">{error || "Please try again later."}</p>
        <Button variant="emerald" onClick={loadData} className="rounded-xl text-xs font-bold px-6 shadow-xs text-white">
          Retry
        </Button>
      </div>
    );
  }

  const filteredActivity = data.recentActivity.filter((item) => {
    if (activeFilter === "EARN") return item.points > 0;
    if (activeFilter === "REDEEM") return item.points < 0;
    return true;
  });

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 uppercase tracking-wider">
              {data.tierName}
            </span>
            <span className="text-slate-300">•</span>
            <span className="text-xs text-slate-500 font-mono">
              Earn Rate: {data.earnMultiplier}x Points
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-1">
            Loyalty Rewards Program
          </h1>
          <p className="text-xs text-slate-500">
            Earn reward points on every order in Siliguri and redeem for instant discounts at checkout.
          </p>
        </div>

        <Link href="/shop">
          <Button variant="emerald" className="rounded-xl text-xs font-bold gap-1.5 shadow-xs text-white">
            <ShoppingBag className="h-3.5 w-3.5" /> Shop to Earn Points
          </Button>
        </Link>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Points Balance Card */}
        <div className="rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50 via-white to-white p-5 text-slate-900 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
              Active Points
            </span>
            <div className="h-8 w-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
              <Award className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-3xl font-black text-slate-900">{data.pointsBalance.toLocaleString()}</span>
            <span className="text-xs text-amber-700 ml-1.5 font-bold">pts</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Available for redemption at checkout
          </p>
        </div>

        {/* Monetary Value Card */}
        <div className="rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-white p-5 text-slate-900 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
              Monetary Value
            </span>
            <div className="h-8 w-8 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <Sparkles className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-3xl font-black text-emerald-700">₹{data.monetaryValue.toFixed(2)}</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Exchange rate: 100 points = ₹10.00
          </p>
        </div>

        {/* Lifetime Earned Card */}
        <div className="rounded-3xl border border-slate-200 bg-white p-5 text-slate-900 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Lifetime Earned
            </span>
            <div className="h-8 w-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-black text-slate-900">{data.lifetimeEarned.toLocaleString()}</span>
            <span className="text-xs text-slate-500 ml-1 font-bold">pts</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Total points earned since joining</p>
        </div>

        {/* Lifetime Redeemed Card */}
        <div className="rounded-3xl border border-slate-200 bg-white p-5 text-slate-900 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Points Redeemed
            </span>
            <div className="h-8 w-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
              <ArrowUpRight className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-black text-slate-900">{data.lifetimeRedeemed.toLocaleString()}</span>
            <span className="text-xs text-slate-500 ml-1 font-bold">pts</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Total discounts utilized: ₹{(data.lifetimeRedeemed * 0.1).toFixed(2)}
          </p>
        </div>
      </div>

      {/* How It Works Explainer Box */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 text-slate-900 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <HelpCircle className="h-4 w-4 text-emerald-600" />
          <span>How Lalgopal Rewards Work</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
            <div className="h-7 w-7 rounded-lg bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center mb-2">
              1
            </div>
            <h4 className="font-bold text-slate-900">Earn on Every Order</h4>
            <p className="text-slate-600 leading-relaxed">
              Earn 1 reward point for every ₹100 spent across in-store and online orders.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
            <div className="h-7 w-7 rounded-lg bg-amber-100 text-amber-800 font-bold flex items-center justify-center mb-2">
              2
            </div>
            <h4 className="font-bold text-slate-900">Simple Redemption</h4>
            <p className="text-slate-600 leading-relaxed">
              Redeem in increments of 100 points (100 pts = ₹10 instant discount) during checkout.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
            <div className="h-7 w-7 rounded-lg bg-cyan-100 text-cyan-800 font-bold flex items-center justify-center mb-2">
              3
            </div>
            <h4 className="font-bold text-slate-900">Stack with Coupons</h4>
            <p className="text-slate-600 leading-relaxed">
              Combine your loyalty points with store coupons and cashback for maximum savings.
            </p>
          </div>
        </div>
      </div>

      {/* Activity History Ledger */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 text-slate-900 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Points Activity Ledger</h3>
            <p className="text-xs text-slate-500">Complete record of points earned and redeemed</p>
          </div>

          {/* Filter Chips */}
          <div className="flex items-center gap-1.5 text-xs">
            {(["ALL", "EARN", "REDEEM"] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setActiveFilter(filter)}
                className={`px-3 py-1 rounded-xl font-bold transition-colors ${
                  activeFilter === filter
                    ? "bg-slate-900 text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 border border-slate-200 hover:text-slate-900"
                }`}
              >
                {filter === "ALL" ? "All Activity" : filter === "EARN" ? "Earned" : "Redeemed"}
              </button>
            ))}
          </div>
        </div>

        {filteredActivity.length === 0 ? (
          <div className="py-12 text-center text-slate-400 space-y-2">
            <Clock className="mx-auto h-8 w-8 text-slate-400" />
            <p className="text-xs">No points activity found in this category.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredActivity.map((item) => {
              const isCredit = item.points > 0;

              return (
                <div key={item.id} className="py-3.5 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3">
                    <div
                      className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isCredit
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-rose-50 text-rose-700 border border-rose-200"
                      }`}
                    >
                      {isCredit ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">{item.description}</p>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500">
                        <span>
                          {new Date(item.createdAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                        {item.orderNumber && (
                          <>
                            <span>•</span>
                            <Link
                              href={`/account/orders`}
                              className="text-emerald-700 hover:underline font-mono inline-flex items-center gap-0.5"
                            >
                              <span>#{item.orderNumber}</span>
                            </Link>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <span
                      className={`font-black text-sm block ${
                        isCredit ? "text-emerald-700" : "text-rose-700"
                      }`}
                    >
                      {isCredit ? `+${item.points}` : item.points} pts
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      Bal: {item.balanceAfter} pts
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

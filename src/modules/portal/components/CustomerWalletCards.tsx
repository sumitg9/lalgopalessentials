"use client";

import * as React from "react";
import Link from "next/link";
import { Award, Wallet, ArrowUpRight, ArrowDownRight, Sparkles, TrendingUp, History } from "lucide-react";
import { CustomerDashboardData } from "@/types/portal.types";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface CustomerWalletCardsProps {
  wallet: CustomerDashboardData["wallet"];
  loyalty: CustomerDashboardData["loyalty"];
}

export function CustomerWalletCards({ wallet, loyalty }: CustomerWalletCardsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* 1. CASHBACK WALLET CARD */}
      <Card className="border-slate-200 bg-white text-slate-900 shadow-xs relative overflow-hidden" id="cashback">
        <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
          <Wallet className="h-32 w-32 text-emerald-600" />
        </div>

        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center border border-emerald-100">
              <Wallet className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-sm font-bold text-slate-900">Cashback Wallet</CardTitle>
              <p className="text-[11px] text-slate-500">Reusable balance for online & store orders</p>
            </div>
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            ACTIVE
          </span>
        </CardHeader>

        <CardContent className="space-y-4 pt-2">
          <div className="flex items-baseline justify-between">
            <div>
              <div className="text-3xl font-extrabold text-slate-900 tracking-tight">
                ₹{wallet.cashbackBalance.toFixed(2)}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Lifetime Earned: <strong className="text-emerald-700">₹{wallet.lifetimeCashbackEarned.toFixed(2)}</strong>
              </p>
            </div>
            <Link href="/shop">
              <Button size="sm" variant="emerald" className="text-xs font-semibold h-8 gap-1 shadow-xs text-white">
                Shop to Use
              </Button>
            </Link>
          </div>

          {/* Recent Cashback Activity */}
          <div className="border-t border-slate-100 pt-3 space-y-2">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
              <History className="h-3 w-3" /> Recent Wallet Activity
            </p>
            {wallet.recentCashbackTransactions.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No wallet transactions yet. Place an order to earn cashback!</p>
            ) : (
              <div className="space-y-1.5">
                {wallet.recentCashbackTransactions.map((t) => (
                  <div key={t.id} className="flex items-center justify-between text-xs py-1 border-b border-slate-100 last:border-0">
                    <div className="flex items-center gap-1.5">
                      {t.type === "EARNED" || t.type === "REFUNDED" ? (
                        <ArrowDownRight className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      ) : (
                        <ArrowUpRight className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                      )}
                      <span className="text-slate-700 truncate max-w-[200px]">{t.description || t.type}</span>
                    </div>
                    <span className={`font-mono font-bold ${t.type === "EARNED" || t.type === "REFUNDED" ? "text-emerald-700" : "text-amber-700"}`}>
                      {t.type === "EARNED" || t.type === "REFUNDED" ? `+₹${t.amount.toFixed(2)}` : `-₹${t.amount.toFixed(2)}`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 2. REWARD POINTS CARD */}
      <Card className="border-slate-200 bg-white text-slate-900 shadow-xs relative overflow-hidden" id="rewards">
        <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
          <Award className="h-32 w-32 text-indigo-600" />
        </div>

        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center border border-indigo-100">
              <Award className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-sm font-bold text-slate-900">Loyalty Rewards</CardTitle>
              <p className="text-[11px] text-slate-500">Earn points on every ₹100 spent</p>
            </div>
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
            {loyalty.tier} TIER
          </span>
        </CardHeader>

        <CardContent className="space-y-4 pt-2">
          <div className="flex items-baseline justify-between">
            <div>
              <div className="text-3xl font-extrabold text-slate-900 tracking-tight flex items-baseline gap-2">
                <span>{loyalty.pointsBalance}</span>
                <span className="text-sm font-semibold text-indigo-600">pts</span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Redeem Value: <strong className="text-indigo-700">₹{loyalty.monetaryValue.toFixed(2)}</strong> (100 pts = ₹10)
              </p>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-400 block">Lifetime Earned</span>
              <span className="text-xs font-mono font-bold text-slate-800">{loyalty.lifetimeEarned} pts</span>
            </div>
          </div>

          {/* Recent Points Activity */}
          <div className="border-t border-slate-100 pt-3 space-y-2">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
              <History className="h-3 w-3" /> Recent Points Activity
            </p>
            {loyalty.recentRewardTransactions.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No points history yet. Start earning on your next order!</p>
            ) : (
              <div className="space-y-1.5">
                {loyalty.recentRewardTransactions.map((rt) => (
                  <div key={rt.id} className="flex items-center justify-between text-xs py-1 border-b border-slate-100 last:border-0">
                    <div className="flex items-center gap-1.5">
                      {rt.type === "EARN" || rt.type === "BONUS" ? (
                        <ArrowDownRight className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                      ) : (
                        <ArrowUpRight className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                      )}
                      <span className="text-slate-700 truncate max-w-[200px]">{rt.description || rt.type}</span>
                    </div>
                    <span className={`font-mono font-bold ${rt.type === "EARN" || rt.type === "BONUS" ? "text-indigo-700" : "text-amber-700"}`}>
                      {rt.type === "EARN" || rt.type === "BONUS" ? `+${rt.points} pts` : `-${rt.points} pts`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

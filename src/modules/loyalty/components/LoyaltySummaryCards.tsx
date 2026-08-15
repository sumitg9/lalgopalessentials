"use client";

import * as React from "react";
import { Users, Award, Gift, PiggyBank } from "lucide-react";
import { Card } from "@/components/ui/card";
import { LoyaltySummaryStats } from "@/types/loyalty.types";
import { formatCurrency } from "@/lib/utils";

interface LoyaltySummaryCardsProps {
  stats: LoyaltySummaryStats;
}

export function LoyaltySummaryCards({ stats }: LoyaltySummaryCardsProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <Card className="p-4 flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
          <Users className="h-5 w-5" />
        </div>
        <div>
          <span className="text-xs text-muted-foreground block font-medium">Active Members</span>
          <span className="text-xl font-extrabold text-foreground font-mono">{stats.totalMembers}</span>
        </div>
      </Card>

      <Card className="p-4 flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center shrink-0">
          <Award className="h-5 w-5" />
        </div>
        <div>
          <span className="text-xs text-muted-foreground block font-medium">Lifetime Issued</span>
          <span className="text-xl font-extrabold text-foreground font-mono">{stats.totalPointsIssued.toLocaleString()} pts</span>
        </div>
      </Card>

      <Card className="p-4 flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
          <Gift className="h-5 w-5" />
        </div>
        <div>
          <span className="text-xs text-muted-foreground block font-medium">Lifetime Redeemed</span>
          <span className="text-xl font-extrabold text-foreground font-mono">{stats.totalPointsRedeemed.toLocaleString()} pts</span>
        </div>
      </Card>

      <Card className="p-4 flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center shrink-0">
          <PiggyBank className="h-5 w-5" />
        </div>
        <div>
          <span className="text-xs text-muted-foreground block font-medium">Outstanding Balance</span>
          <span className="text-xl font-extrabold text-emerald-600 font-mono">{stats.netOutstandingPoints.toLocaleString()} pts</span>
        </div>
      </Card>
    </div>
  );
}

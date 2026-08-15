import * as React from "react";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  growthPercentage?: number;
  icon: React.ComponentType<{ className?: string }>;
  iconColorClass?: string;
  isLoading?: boolean;
}

export function StatCard({
  title,
  value,
  subtitle,
  growthPercentage,
  icon: Icon,
  iconColorClass = "text-emerald-600 bg-emerald-500/15 border-emerald-500/20",
  isLoading = false,
}: StatCardProps) {
  if (isLoading) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-9 w-9 rounded-lg" />
        </CardHeader>
        <CardContent className="space-y-2">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-3 w-20" />
        </CardContent>
      </Card>
    );
  }

  const isPositiveGrowth = (growthPercentage || 0) >= 0;

  return (
    <Card className="transition-all hover:shadow-md border">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <div className={cn("flex h-9 w-9 items-center justify-center rounded-lg border", iconColorClass)}>
          <Icon className="h-5 w-5" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-extrabold text-foreground tracking-tight">{value}</div>
        <div className="flex items-center justify-between mt-1.5">
          {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
          {growthPercentage !== undefined && (
            <p
              className={cn(
                "text-xs font-semibold flex items-center gap-0.5",
                isPositiveGrowth ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"
              )}
            >
              {isPositiveGrowth ? (
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <ArrowDownRight className="h-3.5 w-3.5 shrink-0" />
              )}
              {Math.abs(growthPercentage)}%
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

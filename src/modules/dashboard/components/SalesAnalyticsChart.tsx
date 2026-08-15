"use client";

import * as React from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { SalesTrendPoint } from "@/types/dashboard";
import { formatCurrency } from "@/lib/utils";
import { ChartSkeleton } from "@/components/ui/skeleton";

interface SalesAnalyticsChartProps {
  data: SalesTrendPoint[];
  isLoading?: boolean;
}

export function SalesAnalyticsChart({ data, isLoading }: SalesAnalyticsChartProps) {
  if (isLoading) return <ChartSkeleton />;

  return (
    <Card className="col-span-1 lg:col-span-2">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle className="text-base font-bold">Sales & Revenue Analytics</CardTitle>
          <CardDescription className="text-xs mt-0.5">Real-time store revenue & order volume trend</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="pt-4">
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#059669" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#059669" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(156, 163, 175, 0.15)" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#888888" />
              <YAxis tick={{ fontSize: 11 }} stroke="#888888" tickFormatter={(val) => `₹${val / 1000}k`} />
              <Tooltip
                formatter={(value: number) => [formatCurrency(value), "Sales Revenue"]}
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  borderColor: "hsl(var(--border))",
                  borderRadius: "0.5rem",
                  fontSize: "12px",
                }}
              />
              <Area
                type="monotone"
                dataKey="sales"
                stroke="#059669"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#salesGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

"use client";

import * as React from "react";
import { DollarSign, Package, AlertTriangle, AlertCircle, PieChart } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { InventoryValuationSummary } from "@/types/inventory.types";
import { formatCurrency } from "@/lib/utils";

interface InventoryValuationCardProps {
  summary: InventoryValuationSummary;
}

export function InventoryValuationCard({ summary }: InventoryValuationCardProps) {
  return (
    <div className="space-y-6">
      {/* Top 4 KPI Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-emerald-500">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-muted-foreground">Total Physical Valuation</p>
              <h3 className="text-2xl font-extrabold text-emerald-600 mt-1">{formatCurrency(summary.totalValuationAmount)}</h3>
              <p className="text-[11px] text-muted-foreground mt-0.5">Weighted Average Cost basis</p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-emerald-500/15 text-emerald-600 flex items-center justify-center">
              <DollarSign className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-blue-500">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-muted-foreground">Total Physical Units On Hand</p>
              <h3 className="text-2xl font-extrabold text-foreground mt-1">{summary.totalQuantityOnHand}</h3>
              <p className="text-[11px] text-muted-foreground mt-0.5">Across {summary.totalItemsCount} product SKUs</p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-blue-500/15 text-blue-600 flex items-center justify-center">
              <Package className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-amber-500">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-muted-foreground">Low / Critical Stock Items</p>
              <h3 className="text-2xl font-extrabold text-amber-600 mt-1">{summary.lowStockCount + summary.criticalStockCount}</h3>
              <p className="text-[11px] text-amber-600 font-medium mt-0.5">Requires replenishment</p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-amber-500/15 text-amber-600 flex items-center justify-center">
              <AlertTriangle className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-red-500">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-muted-foreground">Out of Stock Items</p>
              <h3 className="text-2xl font-extrabold text-red-500 mt-1">{summary.outOfStockCount}</h3>
              <p className="text-[11px] text-red-500 font-medium mt-0.5">Zero available stock</p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-red-500/15 text-red-500 flex items-center justify-center">
              <AlertCircle className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Category Breakdown Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <PieChart className="h-5 w-5 text-emerald-600" /> Category Inventory Valuation Breakdown
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="text-xs">Category Name</TableHead>
                <TableHead className="text-xs text-right">Product Count</TableHead>
                <TableHead className="text-xs text-right">Total Units On Hand</TableHead>
                <TableHead className="text-xs text-right">Category Valuation (₹)</TableHead>
                <TableHead className="text-xs text-right">% of Total Value</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {summary.categoryBreakdown.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-xs text-muted-foreground py-8">
                    No category breakdown available.
                  </TableCell>
                </TableRow>
              ) : (
                summary.categoryBreakdown.map((cat) => {
                  const pct = summary.totalValuationAmount > 0
                    ? ((cat.valuation / summary.totalValuationAmount) * 100).toFixed(1)
                    : "0.0";
                  return (
                    <TableRow key={cat.categoryId}>
                      <TableCell className="font-semibold text-xs text-foreground">{cat.categoryName}</TableCell>
                      <TableCell className="text-xs text-right font-medium">{cat.itemCount} SKUs</TableCell>
                      <TableCell className="text-xs text-right font-bold">{cat.totalQuantity}</TableCell>
                      <TableCell className="text-xs text-right font-extrabold text-emerald-600 font-mono">
                        {formatCurrency(cat.valuation)}
                      </TableCell>
                      <TableCell className="text-xs text-right font-mono font-semibold">{pct}%</TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

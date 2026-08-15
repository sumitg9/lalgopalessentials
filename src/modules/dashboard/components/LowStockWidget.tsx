import * as React from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { LowStockProduct } from "@/types/dashboard";
import { TableSkeleton } from "@/components/ui/skeleton";

interface LowStockWidgetProps {
  products: LowStockProduct[];
  isLoading?: boolean;
}

export function LowStockWidget({ products, isLoading }: LowStockWidgetProps) {
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Low Stock Warnings</CardTitle>
        </CardHeader>
        <CardContent>
          <TableSkeleton rows={4} />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-amber-500/20">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            <span>Low Stock Alerts</span>
          </CardTitle>
          <CardDescription className="text-xs mt-0.5">Items below minimum stock threshold</CardDescription>
        </div>
        <Link href="/inventory?filter=low_stock">
          <Button variant="ghost" size="sm" className="gap-1 text-xs text-amber-600 hover:text-amber-700">
            View All <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Link>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-xs">Product</TableHead>
              <TableHead className="text-xs text-right">Stock</TableHead>
              <TableHead className="text-xs text-right">Min Threshold</TableHead>
              <TableHead className="text-xs text-right">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="font-semibold text-xs">
                  <div>
                    <p className="truncate max-w-[150px]">{item.name}</p>
                    <p className="text-[10px] text-muted-foreground font-mono">{item.sku}</p>
                  </div>
                </TableCell>
                <TableCell className="text-xs text-right font-bold text-amber-600">
                  {item.currentStock} {item.unit}
                </TableCell>
                <TableCell className="text-xs text-right text-muted-foreground">
                  {item.minimumStock} {item.unit}
                </TableCell>
                <TableCell className="text-xs text-right">
                  <StatusBadge type="inventory" status={item.status} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

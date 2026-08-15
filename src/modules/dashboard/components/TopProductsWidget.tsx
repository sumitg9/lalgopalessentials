import * as React from "react";
import { Award, ArrowUpRight } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { TopProduct } from "@/types/dashboard";
import { formatCurrency } from "@/lib/utils";
import { TableSkeleton } from "@/components/ui/skeleton";

interface TopProductsWidgetProps {
  products: TopProduct[];
  isLoading?: boolean;
}

export function TopProductsWidget({ products, isLoading }: TopProductsWidgetProps) {
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Top Selling Products</CardTitle>
        </CardHeader>
        <CardContent>
          <TableSkeleton rows={4} />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-bold flex items-center gap-2">
          <Award className="h-5 w-5 text-amber-500" />
          <span>Top Selling Products</span>
        </CardTitle>
        <CardDescription className="text-xs">Highest grossing product SKUs</CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-xs">Product</TableHead>
              <TableHead className="text-xs">Category</TableHead>
              <TableHead className="text-xs text-right">Sold</TableHead>
              <TableHead className="text-xs text-right">Revenue</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="font-semibold text-xs">
                  <div>
                    <p className="truncate max-w-[160px]">{item.name}</p>
                    <p className="text-[10px] text-muted-foreground font-mono">{item.sku}</p>
                  </div>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">{item.categoryName}</TableCell>
                <TableCell className="text-xs text-right font-medium">{item.quantitySold}</TableCell>
                <TableCell className="text-xs text-right font-bold text-emerald-600">
                  <div className="flex items-center justify-end gap-1">
                    <span>{formatCurrency(item.revenue)}</span>
                    <ArrowUpRight className="h-3 w-3 text-emerald-500 shrink-0" />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

import * as React from "react";
import Link from "next/link";
import { Receipt, ArrowRight } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { RecentOrder } from "@/types/dashboard";
import { formatCurrency } from "@/lib/utils";
import { TableSkeleton } from "@/components/ui/skeleton";

interface RecentOrdersWidgetProps {
  orders: RecentOrder[];
  isLoading?: boolean;
}

export function RecentOrdersWidget({ orders, isLoading }: RecentOrdersWidgetProps) {
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Orders</CardTitle>
        </CardHeader>
        <CardContent>
          <TableSkeleton rows={4} />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="col-span-1 lg:col-span-2">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <Receipt className="h-5 w-5 text-emerald-600" />
            <span>Recent Orders & Transactions</span>
          </CardTitle>
          <CardDescription className="text-xs mt-0.5">Latest POS transactions and billing activity</CardDescription>
        </div>
        <Link href="/orders">
          <Button variant="ghost" size="sm" className="gap-1 text-xs">
            View All <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Link>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-xs">Order Number</TableHead>
              <TableHead className="text-xs">Customer</TableHead>
              <TableHead className="text-xs">Date</TableHead>
              <TableHead className="text-xs text-right">Payment</TableHead>
              <TableHead className="text-xs text-right">Status</TableHead>
              <TableHead className="text-xs text-right">Total</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((ord) => (
              <TableRow key={ord.id}>
                <TableCell className="font-semibold text-xs font-mono text-emerald-700 dark:text-emerald-400">
                  {ord.orderNumber}
                </TableCell>
                <TableCell className="text-xs font-medium text-foreground">{ord.customerName}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{ord.createdAt}</TableCell>
                <TableCell className="text-xs text-right">
                  <StatusBadge type="payment" status={ord.paymentStatus} />
                </TableCell>
                <TableCell className="text-xs text-right">
                  <StatusBadge type="order" status={ord.status} />
                </TableCell>
                <TableCell className="text-xs text-right font-bold text-foreground">
                  {formatCurrency(ord.totalAmount)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

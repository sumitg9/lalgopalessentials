"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Printer, ShoppingBag, CreditCard, User, Store as StoreIcon } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ReceiptModal } from "@/modules/pos/components/ReceiptModal";
import { getTransactionByIdAction } from "@/modules/pos/actions/pos.actions";
import { formatCurrency } from "@/lib/utils";
import { ReceiptData } from "@/modules/pos/services/receipt.service";

export default function POSTransactionDetailPage() {
  const params = useParams();
  const id = params?.id as string;
  const storeId = "store_delhi_01";

  const [order, setOrder] = React.useState<any | null>(null);
  const [receiptModalOpen, setReceiptModalOpen] = React.useState(false);
  const [receiptData, setReceiptData] = React.useState<ReceiptData | null>(null);

  React.useEffect(() => {
    if (id) {
      getTransactionByIdAction(id, storeId).then((ord) => {
        setOrder(ord);
        setReceiptData({
          storeName: ord.store.name,
          storeAddress: ord.store.address || undefined,
          storePhone: ord.store.phone || undefined,
          gstNumber: ord.store.gstNumber || undefined,
          orderNumber: ord.orderNumber,
          createdAt: ord.createdAt instanceof Date ? ord.createdAt.toISOString() : String(ord.createdAt),
          cashierName: ord.cashier?.name || "Online Cashier",
          customerName: ord.customer?.name || "Walk-in Customer",
          items: ord.items.map((i: any) => ({
            name: i.productNameSnapshot,
            sku: i.skuSnapshot,
            quantity: Number(i.quantity),
            unitName: "PCS",
            unitPrice: Number(i.unitPrice),
            lineDiscount: Number(i.discount),
            lineTotal: Number(i.total),
          })),
          subtotal: Number(ord.subtotal),
          discountTotal: Number(ord.discount),
          taxTotal: Number(ord.tax),
          cgst: Number(ord.tax) / 2,
          sgst: Number(ord.tax) / 2,
          roundOff: Number(ord.roundOff),
          grandTotal: Number(ord.total),
          paidAmount: Number(ord.paidAmount),
          changeAmount: Number(ord.changeAmount),
          payments: ord.payments.map((p: any) => ({ method: p.method, amount: Number(p.amount) })),
        });
      });
    }
  }, [id, storeId]);

  if (!order) return <div className="p-12 text-center text-xs text-muted-foreground">Loading sale transaction details...</div>;

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      <div>
        <Link href="/pos/transactions" className="text-xs text-emerald-600 font-semibold flex items-center gap-1 mb-2 hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Sales History
        </Link>
        <PageHeader title={`Sale Receipt #${order.orderNumber}`} description={`Transaction ID: ${order.id}`}>
          <Button variant="emerald" size="sm" onClick={() => setReceiptModalOpen(true)} className="gap-1.5 text-xs font-bold">
            <Printer className="h-4 w-4" /> Print Thermal Receipt
          </Button>
        </PageHeader>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <ShoppingBag className="h-5 w-5 text-emerald-600" /> Line Items ({order.items.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Product & SKU</TableHead>
                  <TableHead className="text-xs text-center">Qty</TableHead>
                  <TableHead className="text-xs text-right">Unit Price</TableHead>
                  <TableHead className="text-xs text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {order.items.map((item: any) => (
                  <TableRow key={item.id}>
                    <TableCell className="text-xs font-bold text-foreground">
                      {item.productNameSnapshot}
                      <span className="block font-mono text-[10px] text-muted-foreground">SKU: {item.skuSnapshot}</span>
                    </TableCell>
                    <TableCell className="text-xs text-center font-bold">{Number(item.quantity)}</TableCell>
                    <TableCell className="text-xs text-right font-mono">{formatCurrency(Number(item.unitPrice))}</TableCell>
                    <TableCell className="text-xs text-right font-bold font-mono text-emerald-600">
                      {formatCurrency(Number(item.total))}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <div className="p-4 border-t space-y-1 text-xs bg-muted/20">
              <div className="flex justify-between text-muted-foreground"><span>Subtotal:</span><span>{formatCurrency(Number(order.subtotal))}</span></div>
              <div className="flex justify-between text-emerald-600"><span>Discount:</span><span>-{formatCurrency(Number(order.discount))}</span></div>
              <div className="flex justify-between text-muted-foreground"><span>GST Tax:</span><span>{formatCurrency(Number(order.tax))}</span></div>
              <div className="flex justify-between font-extrabold text-foreground text-sm pt-2 border-t">
                <span>Grand Total:</span>
                <span className="text-emerald-600 font-mono">{formatCurrency(Number(order.total))}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-emerald-600" /> Payment & Status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div>
              <span className="text-muted-foreground block text-[11px]">Sale Status</span>
              <Badge variant={order.status === "COMPLETED" ? "success" : "destructive"}>{order.status}</Badge>
            </div>

            <div>
              <span className="text-muted-foreground block text-[11px]">Cashier</span>
              <span className="font-bold text-foreground">{order.cashier.name}</span>
            </div>

            <div>
              <span className="text-muted-foreground block text-[11px]">Customer</span>
              <span className="font-bold text-foreground">{order.customer?.name || "Walk-in Customer"}</span>
            </div>

            <div className="pt-2 border-t space-y-2">
              <span className="font-bold text-foreground block">Payment Splits ({order.payments.length})</span>
              {order.payments.map((p: any) => (
                <div key={p.id} className="flex justify-between p-2 rounded border bg-card">
                  <Badge variant="outline" className="font-mono text-[10px]">{p.method}</Badge>
                  <span className="font-bold font-mono">{formatCurrency(Number(p.amount))}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <ReceiptModal
        open={receiptModalOpen}
        receiptData={receiptData}
        onOpenChange={setReceiptModalOpen}
      />
    </div>
  );
}

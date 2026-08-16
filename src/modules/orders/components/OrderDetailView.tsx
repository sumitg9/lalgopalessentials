"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Printer,
  FileText,
  RotateCcw,
  Ban,
  ShoppingBag,
  CreditCard,
  User,
  History,
  CheckCircle2,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { OrderDetail } from "@/types/orders.types";
import { formatCurrency } from "@/lib/utils";
import { PDFInvoiceService } from "../services/pdf-invoice.service";
import { ReceiptService } from "@/modules/pos/services/receipt.service";
import { PermissionGate } from "@/components/auth/PermissionGate";

interface OrderDetailViewProps {
  order: OrderDetail;
  onOpenRefundModal: () => void;
  onCancelOrder: () => void;
}

export function OrderDetailView({ order, onOpenRefundModal, onCancelOrder }: OrderDetailViewProps) {
  const handleDownloadPdf = () => {
    const htmlContent = PDFInvoiceService.generateA4InvoiceHtml(order);
    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write(htmlContent);
    win.document.close();
    win.focus();
    setTimeout(() => {
      win.print();
    }, 250);
  };

  const handlePrintThermal = () => {
    const receiptData = {
      storeName: order.storeName,
      storeAddress: order.storeAddress || undefined,
      storePhone: order.storePhone || undefined,
      gstNumber: order.storeGst || undefined,
      orderNumber: order.orderNumber,
      createdAt: order.createdAt,
      cashierName: order.cashierName || "Online Cashier",
      customerName: order.customerName,
      items: order.items.map((i) => ({
        name: i.productNameSnapshot,
        sku: i.skuSnapshot,
        quantity: i.quantity,
        unitName: "PCS",
        unitPrice: i.unitPrice,
        lineDiscount: i.discount,
        lineTotal: i.total,
      })),
      subtotal: order.subtotal,
      discountTotal: order.discount,
      taxTotal: order.tax,
      cgst: order.tax / 2,
      sgst: order.tax / 2,
      roundOff: order.roundOff,
      grandTotal: order.total,
      paidAmount: order.paidAmount,
      changeAmount: order.changeAmount,
      payments: order.payments.map((p) => ({ method: p.method, amount: p.amount })),
    };

    const htmlContent = ReceiptService.generateThermalReceiptHtml(receiptData, 80);
    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write(htmlContent);
    win.document.close();
    win.focus();
    setTimeout(() => {
      win.print();
    }, 250);
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card p-4 rounded-xl border">
        <div>
          <Link href="/orders" className="text-xs text-emerald-600 font-semibold flex items-center gap-1 mb-1 hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Orders Directory
          </Link>
          <h1 className="text-xl font-extrabold text-foreground flex items-center gap-2">
            Order #{order.orderNumber}
            <Badge variant="outline" className="font-mono text-xs font-normal">
              {order.source} ({order.channel})
            </Badge>
          </h1>
          <p className="text-xs text-muted-foreground">
            Created on {new Date(order.createdAt).toLocaleString("en-IN", { dateStyle: "long", timeStyle: "medium" })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={handleDownloadPdf} className="gap-1 text-xs font-semibold">
            <FileText className="h-4 w-4 text-emerald-600" /> A4 Invoice PDF
          </Button>

          <Button type="button" variant="outline" size="sm" onClick={handlePrintThermal} className="gap-1 text-xs font-semibold">
            <Printer className="h-4 w-4 text-emerald-600" /> Thermal Receipt
          </Button>

          <PermissionGate permission="pos.refund">
            {order.refundableAmount > 0 && order.status !== "VOIDED" && order.status !== "CANCELLED" && (
              <Button type="button" variant="outline" size="sm" onClick={onOpenRefundModal} className="gap-1 text-xs font-bold text-amber-600 border-amber-500/30">
                <RotateCcw className="h-4 w-4" /> Process Refund
              </Button>
            )}
          </PermissionGate>

          {order.status === "PENDING" && (
            <Button type="button" variant="destructive" size="sm" onClick={onCancelOrder} className="gap-1 text-xs font-bold">
              <Ban className="h-4 w-4" /> Cancel Order
            </Button>
          )}
        </div>
      </div>

      {/* Main Grid: 2 Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (8 cols): Line Items & Payment / Refund History */}
        <div className="lg:col-span-8 space-y-6">
          {/* Order Items Table */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-emerald-600" /> Purchased Line Items ({order.items.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead className="text-xs">Product & SKU Snapshot</TableHead>
                    <TableHead className="text-xs text-center">Qty</TableHead>
                    <TableHead className="text-xs text-right">Unit Price</TableHead>
                    <TableHead className="text-xs text-right">Discount</TableHead>
                    <TableHead className="text-xs text-center">Tax %</TableHead>
                    <TableHead className="text-xs text-right">Line Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {order.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="text-xs font-bold text-foreground">
                        {item.productNameSnapshot}
                        <span className="block font-mono text-[10px] text-muted-foreground">SKU: {item.skuSnapshot}</span>
                      </TableCell>
                      <TableCell className="text-xs text-center font-bold">{item.quantity}</TableCell>
                      <TableCell className="text-xs text-right font-mono">{formatCurrency(item.unitPrice)}</TableCell>
                      <TableCell className="text-xs text-right font-mono text-emerald-600">
                        {item.discount > 0 ? `-${formatCurrency(item.discount)}` : "—"}
                      </TableCell>
                      <TableCell className="text-xs text-center font-mono">{item.taxRate}%</TableCell>
                      <TableCell className="text-xs text-right font-bold font-mono text-emerald-600">
                        {formatCurrency(item.total)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Payment History Table */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-emerald-600" /> Payment History ({order.payments.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead className="text-xs">Method</TableHead>
                    <TableHead className="text-xs text-right">Amount</TableHead>
                    <TableHead className="text-xs">Reference ID</TableHead>
                    <TableHead className="text-xs">Date & Time</TableHead>
                    <TableHead className="text-xs text-center">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {order.payments.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="text-xs font-bold font-mono">{p.method}</TableCell>
                      <TableCell className="text-xs text-right font-bold font-mono text-emerald-600">
                        {formatCurrency(p.amount)}
                      </TableCell>
                      <TableCell className="text-xs font-mono text-muted-foreground">
                        {p.transactionReference || "—"}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {new Date(p.paidAt).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="success" className="text-[10px]">COMPLETED</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Refund History Table */}
          {order.refunds.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-bold flex items-center gap-2 text-amber-600">
                  <RotateCcw className="h-5 w-5" /> Refund History ({order.refunds.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40">
                      <TableHead className="text-xs">Method</TableHead>
                      <TableHead className="text-xs text-right">Refund Amount</TableHead>
                      <TableHead className="text-xs">Reference ID</TableHead>
                      <TableHead className="text-xs">Date & Time</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {order.refunds.map((ref) => (
                      <TableRow key={ref.id}>
                        <TableCell className="text-xs font-bold font-mono">{ref.method}</TableCell>
                        <TableCell className="text-xs text-right font-bold font-mono text-amber-600">
                          -{formatCurrency(ref.amount)}
                        </TableCell>
                        <TableCell className="text-xs font-mono text-muted-foreground">{ref.reference || "—"}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {new Date(ref.createdAt).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Column (4 cols): Financial Breakdown, Customer & Audit Timeline */}
        <div className="lg:col-span-4 space-y-6">
          {/* Financial Breakdown Card */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold">Financial Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <div className="flex justify-between text-muted-foreground"><span>Subtotal:</span><span className="font-semibold text-foreground">{formatCurrency(order.subtotal)}</span></div>
              {order.discount > 0 && <div className="flex justify-between text-emerald-600"><span>Discount:</span><span className="font-semibold">-{formatCurrency(order.discount)}</span></div>}
              <div className="flex justify-between text-muted-foreground"><span>GST Tax Total:</span><span className="font-semibold text-foreground">{formatCurrency(order.tax)}</span></div>
              {order.roundOff !== 0 && <div className="flex justify-between text-muted-foreground text-[11px]"><span>Round Off:</span><span>{order.roundOff > 0 ? "+" : ""}{formatCurrency(order.roundOff)}</span></div>}
              <div className="flex justify-between font-extrabold text-sm text-foreground pt-2 border-t"><span>GRAND TOTAL:</span><span className="text-emerald-600 font-mono text-base">{formatCurrency(order.total)}</span></div>
              <div className="flex justify-between text-muted-foreground pt-1"><span>Total Paid:</span><span className="font-bold font-mono text-foreground">{formatCurrency(order.paidAmount)}</span></div>
              {order.alreadyRefundedAmount > 0 && <div className="flex justify-between text-amber-600"><span>Already Refunded:</span><span className="font-bold font-mono">-{formatCurrency(order.alreadyRefundedAmount)}</span></div>}
              <div className="flex justify-between text-emerald-600 font-bold pt-1 border-t"><span>Refundable Balance:</span><span className="font-mono">{formatCurrency(order.refundableAmount)}</span></div>
            </CardContent>
          </Card>

          {/* Customer & Cashier Card */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <User className="h-5 w-5 text-emerald-600" /> Customer & Cashier
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div>
                <span className="text-muted-foreground block text-[11px]">Customer</span>
                <span className="font-bold text-foreground text-sm">{order.customerName}</span>
                {order.customerPhone && <span className="block text-[11px] font-mono text-muted-foreground">Ph: {order.customerPhone}</span>}
              </div>

              <div className="pt-2 border-t">
                <span className="text-muted-foreground block text-[11px]">Cashier / User</span>
                <span className="font-bold text-foreground">{order.cashierName}</span>
              </div>

              <div className="pt-2 border-t">
                <span className="text-muted-foreground block text-[11px]">Store Location</span>
                <span className="font-bold text-foreground">{order.storeName}</span>
              </div>
            </CardContent>
          </Card>

          {/* Audit & Order Event Timeline */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <History className="h-5 w-5 text-emerald-600" /> Order Audit Timeline
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-foreground block">Order Created ({order.source})</span>
                  <span className="text-[10px] text-muted-foreground">{new Date(order.createdAt).toLocaleString("en-IN")}</span>
                </div>
              </div>

              {order.payments.map((p) => (
                <div key={p.id} className="flex items-start gap-2 pt-2 border-t">
                  <CreditCard className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-foreground block">Payment Recorded ({p.method}: {formatCurrency(p.amount)})</span>
                    <span className="text-[10px] text-muted-foreground">{new Date(p.paidAt).toLocaleString("en-IN")}</span>
                  </div>
                </div>
              ))}

              {order.refunds.map((ref) => (
                <div key={ref.id} className="flex items-start gap-2 pt-2 border-t">
                  <RotateCcw className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-amber-600 block">Refund Processed ({ref.method}: {formatCurrency(ref.amount)})</span>
                    <span className="text-[10px] text-muted-foreground">{new Date(ref.createdAt).toLocaleString("en-IN")}</span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

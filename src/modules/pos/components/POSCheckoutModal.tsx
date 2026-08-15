"use client";

import * as React from "react";
import { CreditCard, Banknote, QrCode, CheckCircle2, Loader2, Plus, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { POSCartTotals, POSPaymentSplit } from "@/types/pos.types";
import { PaymentMethod } from "@/types/prisma-enums";
import { PaymentService } from "../services/payment.service";
import { formatCurrency } from "@/lib/utils";

interface POSCheckoutModalProps {
  open: boolean;
  totals: POSCartTotals;
  customerName: string;
  onOpenChange: (open: boolean) => void;
  onCompleteSale: (payments: POSPaymentSplit[]) => Promise<void>;
  isLoading?: boolean;
}

export function POSCheckoutModal({
  open,
  totals,
  customerName,
  onOpenChange,
  onCompleteSale,
  isLoading = false,
}: POSCheckoutModalProps) {
  const [selectedMethod, setSelectedMethod] = React.useState<PaymentMethod | "SPLIT">("CASH");
  const [cashTendered, setCashTendered] = React.useState<number>(totals.grandTotal);
  const [upiRef, setUpiRef] = React.useState<string>("");
  const [splits, setSplits] = React.useState<POSPaymentSplit[]>([
    { method: "CASH", amount: totals.grandTotal },
  ]);

  React.useEffect(() => {
    if (open) {
      setCashTendered(totals.grandTotal);
      setSplits([{ method: "CASH", amount: totals.grandTotal }]);
      setSelectedMethod("CASH");
    }
  }, [open, totals.grandTotal]);

  const payableTotal = totals.grandTotal;

  // Construct active payments payload
  let activePayments: POSPaymentSplit[] = [];
  if (selectedMethod === "CASH") {
    activePayments = [{ method: "CASH", amount: cashTendered }];
  } else if (selectedMethod === "CARD") {
    activePayments = [{ method: "CARD", amount: payableTotal }];
  } else if (selectedMethod === "UPI") {
    activePayments = [{ method: "UPI", amount: payableTotal, transactionReference: upiRef }];
  } else {
    activePayments = splits;
  }

  const validation = PaymentService.validatePayments(payableTotal, activePayments);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validation.isValid || isLoading) return;
    onCompleteSale(activePayments);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-emerald-600" /> Complete POS Payment
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs pt-1">
          {/* Payable Total Display Banner */}
          <div className="p-4 rounded-xl border bg-muted/30 flex items-center justify-between">
            <div>
              <span className="text-muted-foreground block text-[11px]">Payable Total</span>
              <span className="text-2xl font-extrabold text-emerald-600 font-mono">
                {formatCurrency(payableTotal)}
              </span>
            </div>
            <div className="text-right">
              <span className="text-muted-foreground block text-[11px]">Customer</span>
              <span className="font-bold text-foreground text-xs">{customerName}</span>
            </div>
          </div>

          {/* Payment Method Selector Tabs */}
          <div className="grid grid-cols-4 gap-2">
            <button
              type="button"
              onClick={() => setSelectedMethod("CASH")}
              className={`p-3 rounded-xl border text-center font-bold flex flex-col items-center gap-1 transition-all ${
                selectedMethod === "CASH"
                  ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                  : "bg-card border hover:border-emerald-500/50 text-foreground"
              }`}
            >
              <Banknote className="h-5 w-5" /> Cash
            </button>

            <button
              type="button"
              onClick={() => setSelectedMethod("CARD")}
              className={`p-3 rounded-xl border text-center font-bold flex flex-col items-center gap-1 transition-all ${
                selectedMethod === "CARD"
                  ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                  : "bg-card border hover:border-emerald-500/50 text-foreground"
              }`}
            >
              <CreditCard className="h-5 w-5" /> Card
            </button>

            <button
              type="button"
              onClick={() => setSelectedMethod("UPI")}
              className={`p-3 rounded-xl border text-center font-bold flex flex-col items-center gap-1 transition-all ${
                selectedMethod === "UPI"
                  ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                  : "bg-card border hover:border-emerald-500/50 text-foreground"
              }`}
            >
              <QrCode className="h-5 w-5" /> UPI / QR
            </button>

            <button
              type="button"
              onClick={() => setSelectedMethod("SPLIT")}
              className={`p-3 rounded-xl border text-center font-bold flex flex-col items-center gap-1 transition-all ${
                selectedMethod === "SPLIT"
                  ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                  : "bg-card border hover:border-emerald-500/50 text-foreground"
              }`}
            >
              <Plus className="h-5 w-5" /> Split
            </button>
          </div>

          {/* Cash Payment Details */}
          {selectedMethod === "CASH" && (
            <div className="space-y-3 p-4 rounded-xl border bg-card">
              <div className="space-y-1.5">
                <label className="font-semibold">Cash Amount Received (₹) *</label>
                <Input
                  type="number"
                  step="1"
                  value={cashTendered}
                  onChange={(e) => setCashTendered(parseFloat(e.target.value) || 0)}
                  className="h-10 text-base font-bold font-mono"
                />
              </div>

              {/* Quick Cash Denominations */}
              <div className="flex flex-wrap gap-2 pt-1">
                <Button type="button" variant="outline" size="sm" onClick={() => setCashTendered(payableTotal)} className="h-7 text-[11px]">
                  Exact (₹{payableTotal})
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => setCashTendered(Math.ceil(payableTotal / 100) * 100)} className="h-7 text-[11px]">
                  Round 100
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => setCashTendered(500)} className="h-7 text-[11px]">
                  ₹500
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => setCashTendered(2000)} className="h-7 text-[11px]">
                  ₹2000
                </Button>
              </div>

              <div className="flex justify-between items-center pt-2 border-t font-semibold">
                <span>Change to Return:</span>
                <span className="text-sm font-extrabold text-emerald-600 font-mono">
                  {formatCurrency(validation.changeAmount)}
                </span>
              </div>
            </div>
          )}

          {/* UPI Reference Input */}
          {selectedMethod === "UPI" && (
            <div className="space-y-2 p-4 rounded-xl border bg-card">
              <label className="font-semibold">UPI Transaction Reference / Txn ID</label>
              <Input
                type="text"
                placeholder="e.g. UPI1234567890 (Optional)"
                value={upiRef}
                onChange={(e) => setUpiRef(e.target.value)}
                className="h-9 text-xs font-mono"
              />
            </div>
          )}

          {/* Split Payment Builder */}
          {selectedMethod === "SPLIT" && (
            <div className="space-y-3 p-4 rounded-xl border bg-card">
              <label className="font-semibold block">Split Payment Breakdown</label>
              {splits.map((s, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <select
                    value={s.method}
                    onChange={(e) => {
                      const copy = [...splits];
                      copy[idx].method = e.target.value as PaymentMethod;
                      setSplits(copy);
                    }}
                    className="h-9 rounded-lg border bg-background px-2 text-xs"
                  >
                    <option value="CASH">Cash</option>
                    <option value="CARD">Card</option>
                    <option value="UPI">UPI</option>
                  </select>
                  <Input
                    type="number"
                    value={s.amount}
                    onChange={(e) => {
                      const copy = [...splits];
                      copy[idx].amount = parseFloat(e.target.value) || 0;
                      setSplits(copy);
                    }}
                    className="h-9 text-xs font-mono flex-1"
                  />
                  {splits.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setSplits(splits.filter((_, i) => i !== idx))}
                      className="h-9 px-2 text-red-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSplits([...splits, { method: "CARD", amount: 0 }])}
                className="gap-1 text-xs"
              >
                <Plus className="h-3.5 w-3.5" /> Add Payment Split
              </Button>
            </div>
          )}

          {!validation.isValid && (
            <p className="text-xs font-semibold text-red-500">{validation.message}</p>
          )}

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel (ESC)
            </Button>

            <Button
              type="submit"
              disabled={isLoading || !validation.isValid}
              variant="emerald"
              className="gap-1.5 font-bold text-xs"
            >
              {isLoading ? (
                <div className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Processing Sale...</span>
                </div>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" /> Complete Sale (F10)
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

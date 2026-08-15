"use client";

import * as React from "react";
import { RotateCcw, Loader2, AlertCircle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PaymentMethod } from "@/types/prisma-enums";
import { OrderDetail } from "@/types/orders.types";
import { formatCurrency } from "@/lib/utils";

interface RefundModalProps {
  open: boolean;
  order: OrderDetail | null;
  onOpenChange: (open: boolean) => void;
  onConfirmRefund: (input: { amount: number; method: PaymentMethod; reason: string; restockInventory: boolean }) => Promise<void>;
  isLoading?: boolean;
}

export function RefundModal({
  open,
  order,
  onOpenChange,
  onConfirmRefund,
  isLoading = false,
}: RefundModalProps) {
  const [amount, setAmount] = React.useState<number>(0);
  const [method, setMethod] = React.useState<PaymentMethod>("CASH");
  const [reason, setReason] = React.useState<string>("");
  const [restockInventory, setRestockInventory] = React.useState<boolean>(true);

  React.useEffect(() => {
    if (order) {
      setAmount(order.refundableAmount);
      setReason("");
    }
  }, [order]);

  if (!order) return null;

  const isOverRefund = amount > order.refundableAmount || amount <= 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isOverRefund || !reason.trim() || isLoading) return;
    onConfirmRefund({
      amount,
      method,
      reason: reason.trim(),
      restockInventory,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2 text-foreground">
            <RotateCcw className="h-5 w-5 text-amber-500" /> Process Order Refund (#{order.orderNumber})
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs pt-1">
          {/* Refund Financial Summary Box */}
          <div className="p-3.5 rounded-xl border bg-muted/20 space-y-1.5 font-mono">
            <div className="flex justify-between text-muted-foreground">
              <span>Order Total:</span>
              <span>{formatCurrency(order.total)}</span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>Total Paid:</span>
              <span className="font-bold text-foreground">{formatCurrency(order.paidAmount)}</span>
            </div>
            {order.alreadyRefundedAmount > 0 && (
              <div className="flex justify-between text-amber-600">
                <span>Already Refunded:</span>
                <span>-{formatCurrency(order.alreadyRefundedAmount)}</span>
              </div>
            )}
            <div className="flex justify-between font-extrabold text-xs pt-1.5 border-t text-emerald-600">
              <span>MAX REFUNDABLE:</span>
              <span className="text-sm">{formatCurrency(order.refundableAmount)}</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="font-semibold text-foreground">Refund Amount (₹) *</label>
            <Input
              type="number"
              step="0.01"
              max={order.refundableAmount}
              value={amount}
              onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
              className="h-10 text-base font-bold font-mono"
            />
            {isOverRefund && (
              <p className="text-[11px] font-semibold text-red-500 flex items-center gap-1">
                <AlertCircle className="h-3.5 w-3.5" /> Amount cannot exceed maximum refundable balance of {formatCurrency(order.refundableAmount)}.
              </p>
            )}
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-foreground">Refund Payment Method *</label>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as PaymentMethod)}
              className="h-9 w-full rounded-lg border bg-background px-3 text-xs font-semibold"
            >
              <option value="CASH">Cash Refund</option>
              <option value="CARD">Card Refund</option>
              <option value="UPI">UPI Refund</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-foreground">Mandatory Reason for Refund *</label>
            <Input
              type="text"
              placeholder="e.g. Customer returned damaged product / Wrong item purchased"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="h-9 text-xs"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="restock"
              checked={restockInventory}
              onChange={(e) => setRestockInventory(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
            />
            <label htmlFor="restock" className="text-xs font-medium cursor-pointer">
              Restock sellable returned items to inventory
            </label>
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isLoading || isOverRefund || !reason.trim()}
              variant="destructive"
              className="font-bold text-xs gap-1.5"
            >
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Confirm Refund"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

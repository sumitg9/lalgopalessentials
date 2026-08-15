"use client";

import * as React from "react";
import { Award, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoyaltyAdjustmentInput } from "@/types/loyalty.types";

interface PointAdjustmentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: LoyaltyAdjustmentInput) => Promise<void>;
  isLoading?: boolean;
}

export function PointAdjustmentModal({
  open,
  onOpenChange,
  onSubmit,
  isLoading = false,
}: PointAdjustmentModalProps) {
  const [customerId, setCustomerId] = React.useState("");
  const [points, setPoints] = React.useState<number>(100);
  const [type, setType] = React.useState<"BONUS" | "ADJUSTMENT">("BONUS");
  const [reason, setReason] = React.useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerId.trim() || !reason.trim() || isLoading) return;
    onSubmit({
      customerId: customerId.trim(),
      points,
      type,
      reason: reason.trim(),
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <Award className="h-5 w-5 text-emerald-600" /> Staff Points Adjustment
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs pt-1">
          <div className="space-y-1">
            <label className="font-semibold text-foreground">Customer ID *</label>
            <Input
              type="text"
              placeholder="Enter Customer ID"
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="h-9 text-xs font-mono"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-semibold text-foreground">Adjustment Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as any)}
                className="h-9 w-full rounded-lg border bg-background px-3 text-xs font-semibold"
              >
                <option value="BONUS">Credit Bonus Points (+)</option>
                <option value="ADJUSTMENT">Adjustment Debit (-)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-foreground">Points Quantity *</label>
              <Input
                type="number"
                value={points}
                onChange={(e) => setPoints(parseInt(e.target.value) || 0)}
                className="h-9 text-xs font-mono font-bold"
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-foreground">Mandatory Staff Reason *</label>
            <Input
              type="text"
              placeholder="Reason for point adjustment (e.g. Compensation for delayed order)"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="h-9 text-xs"
              required
            />
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading} variant="emerald" className="gap-1.5 font-bold text-xs">
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Commit Point Adjustment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

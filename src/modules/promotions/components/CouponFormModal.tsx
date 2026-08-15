"use client";

import * as React from "react";
import { Tag, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CouponFormValues } from "@/types/promotions.types";
import { CouponType } from "@/types/prisma-enums";

interface CouponFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: CouponFormValues) => Promise<void>;
  isLoading?: boolean;
}

export function CouponFormModal({
  open,
  onOpenChange,
  onSubmit,
  isLoading = false,
}: CouponFormModalProps) {
  const [code, setCode] = React.useState("");
  const [type, setType] = React.useState<CouponType>("FIXED_AMOUNT");
  const [value, setValue] = React.useState<number>(100);
  const [minPurchase, setMinPurchase] = React.useState<number>(500);
  const [maxDiscount, setMaxDiscount] = React.useState<number>(0);
  const [startDate, setStartDate] = React.useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = React.useState(new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10));
  const [usageLimit, setUsageLimit] = React.useState<number>(100);
  const [perCustomerLimit, setPerCustomerLimit] = React.useState<number>(1);
  const [isActive, setIsActive] = React.useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || isLoading) return;
    onSubmit({
      code: code.trim().toUpperCase(),
      type,
      value,
      minPurchase,
      maxDiscount: maxDiscount > 0 ? maxDiscount : undefined,
      startDate,
      endDate,
      usageLimit: usageLimit > 0 ? usageLimit : undefined,
      perCustomerLimit,
      isActive,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <Tag className="h-5 w-5 text-emerald-600" /> Create New Coupon Code
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs pt-1">
          <div className="space-y-1">
            <label className="font-semibold text-foreground">Coupon Code *</label>
            <Input
              type="text"
              placeholder="e.g. SAVE100 or WELCOME50"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="h-9 text-xs font-mono uppercase"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-semibold text-foreground">Discount Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as CouponType)}
                className="h-9 w-full rounded-lg border bg-background px-3 text-xs font-semibold"
              >
                <option value="FIXED_AMOUNT">Fixed Amount (₹)</option>
                <option value="PERCENTAGE">Percentage (%)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-foreground">Discount Value *</label>
              <Input
                type="number"
                value={value}
                onChange={(e) => setValue(parseFloat(e.target.value) || 0)}
                className="h-9 text-xs font-mono font-bold"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-semibold text-foreground">Min Order Purchase (₹)</label>
              <Input
                type="number"
                value={minPurchase}
                onChange={(e) => setMinPurchase(parseFloat(e.target.value) || 0)}
                className="h-9 text-xs font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-foreground">Max Discount Cap (₹)</label>
              <Input
                type="number"
                placeholder="Optional (0 for unlimited)"
                value={maxDiscount}
                onChange={(e) => setMaxDiscount(parseFloat(e.target.value) || 0)}
                className="h-9 text-xs font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-semibold text-foreground">Start Date</label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-9 text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-foreground">Expiry Date</label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-9 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-semibold text-foreground">Total Global Usage Limit</label>
              <Input
                type="number"
                value={usageLimit}
                onChange={(e) => setUsageLimit(parseInt(e.target.value) || 0)}
                className="h-9 text-xs font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-foreground">Per-Customer Limit</label>
              <Input
                type="number"
                value={perCustomerLimit}
                onChange={(e) => setPerCustomerLimit(parseInt(e.target.value) || 1)}
                className="h-9 text-xs font-mono"
              />
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading} variant="emerald" className="gap-1.5 font-bold text-xs">
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Coupon Code"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

"use client";

import * as React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DiscountFormValues } from "@/types/promotions.types";
import { Sparkles, Loader2 } from "lucide-react";

interface DiscountFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: DiscountFormValues) => Promise<void>;
  isLoading?: boolean;
}

export function DiscountFormModal({
  open,
  onOpenChange,
  onSubmit,
  isLoading = false,
}: DiscountFormModalProps) {
  const [name, setName] = React.useState("");
  const [type, setType] = React.useState<"PERCENTAGE" | "FIXED_AMOUNT">("PERCENTAGE");
  const [value, setValue] = React.useState<number>(10);
  const [priority, setPriority] = React.useState<number>(1);
  const [startDate, setStartDate] = React.useState(new Date().toISOString().split("T")[0]);
  const [endDate, setEndDate] = React.useState(
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]
  );
  const [isActive, setIsActive] = React.useState(true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    await onSubmit({
      name: name.trim(),
      type,
      value: Number(value),
      startDate: new Date(startDate).toISOString(),
      endDate: new Date(endDate).toISOString(),
      priority: Number(priority),
      isActive,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-bold">
            <Sparkles className="h-5 w-5 text-emerald-600" />
            <span>Create Store Discount & Special Offer</span>
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">Offer Campaign Name *</label>
            <Input
              placeholder="e.g. Weekend Flash Sale, Monsoon Savings 15%"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="text-xs h-9"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Discount Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as any)}
                className="w-full h-9 rounded-lg border border-input bg-background px-3 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-500"
              >
                <option value="PERCENTAGE">Percentage (%)</option>
                <option value="FIXED_AMOUNT">Fixed Amount (₹)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">
                {type === "PERCENTAGE" ? "Percentage (%) *" : "Discount Amount (₹) *"}
              </label>
              <Input
                type="number"
                min={1}
                max={type === "PERCENTAGE" ? 100 : 100000}
                step="any"
                value={value}
                onChange={(e) => setValue(Number(e.target.value))}
                required
                className="text-xs h-9 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Start Date</label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
                className="text-xs h-9"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">End Date</label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
                className="text-xs h-9"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Evaluation Priority</label>
              <Input
                type="number"
                min={0}
                max={99}
                value={priority}
                onChange={(e) => setPriority(Number(e.target.value))}
                className="text-xs h-9 font-mono"
              />
              <span className="text-[10px] text-slate-400">Higher priority evaluated first</span>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Initial Status</label>
              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="discountIsActive"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                />
                <label htmlFor="discountIsActive" className="text-xs font-semibold text-slate-700 cursor-pointer">
                  Active immediately
                </label>
              </div>
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="emerald"
              size="sm"
              disabled={isLoading}
              className="gap-1 font-bold text-xs"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Creating Offer...</span>
                </>
              ) : (
                <span>Create Offer</span>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

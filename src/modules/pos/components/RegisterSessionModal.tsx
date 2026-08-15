"use client";

import * as React from "react";
import { Lock, Unlock, DollarSign, ArrowUpRight, ArrowDownLeft, CheckCircle2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RegisterSessionSummary } from "@/types/pos.types";
import { openRegisterAction, closeRegisterAction, addCashMovementAction } from "../actions/pos.actions";
import { formatCurrency } from "@/lib/utils";

interface RegisterSessionModalProps {
  open: boolean;
  storeId?: string;
  cashierId?: string;
  sessionSummary: RegisterSessionSummary | null;
  onOpenChange: (open: boolean) => void;
  onRefreshSession: () => void;
}

export function RegisterSessionModal({
  open,
  storeId = "store_delhi_01",
  cashierId = "usr_admin",
  sessionSummary,
  onOpenChange,
  onRefreshSession,
}: RegisterSessionModalProps) {
  const [openingCash, setOpeningCash] = React.useState<number>(5000);
  const [closingCash, setClosingCash] = React.useState<number>(0);
  const [movementType, setMovementType] = React.useState<"CASH_IN" | "CASH_OUT">("CASH_IN");
  const [movementAmount, setMovementAmount] = React.useState<number>(1000);
  const [movementReason, setMovementReason] = React.useState<string>("");
  const [activeTab, setActiveTab] = React.useState<"summary" | "movement">("summary");

  React.useEffect(() => {
    if (sessionSummary) {
      setClosingCash(sessionSummary.expectedCash);
    }
  }, [sessionSummary]);

  const handleOpenRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    await openRegisterAction(storeId, cashierId, openingCash);
    onRefreshSession();
  };

  const handleCloseRegister = async () => {
    if (confirm("Are you sure you want to close the current register session?")) {
      await closeRegisterAction(storeId, cashierId, closingCash);
      onRefreshSession();
      onOpenChange(false);
    }
  };

  const handleAddMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionSummary || !movementReason.trim()) return;
    await addCashMovementAction(storeId, cashierId, {
      registerSessionId: sessionSummary.id,
      type: movementType,
      amount: movementAmount,
      reason: movementReason.trim(),
    });
    setMovementReason("");
    onRefreshSession();
    setActiveTab("summary");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <Lock className="h-5 w-5 text-emerald-600" /> Cash Register Session Management
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 text-xs pt-1">
          {!sessionSummary ? (
            /* Open Register Form */
            <form onSubmit={handleOpenRegister} className="space-y-4 p-4 rounded-xl border bg-card">
              <div className="flex items-center gap-2 text-amber-600 font-bold">
                <Unlock className="h-5 w-5" />
                <span>Register is Currently Closed</span>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Enter initial float cash amount to open the register session for sales operations.
              </p>

              <div className="space-y-1.5">
                <label className="font-semibold">Initial Opening Float Cash (₹) *</label>
                <Input
                  type="number"
                  value={openingCash}
                  onChange={(e) => setOpeningCash(parseFloat(e.target.value) || 0)}
                  className="h-10 text-base font-bold font-mono"
                />
              </div>

              <Button type="submit" variant="emerald" className="w-full h-10 font-bold text-xs">
                Open Register Session
              </Button>
            </form>
          ) : (
            /* Register Summary & Cash Movements */
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-xl border bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400 font-bold">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5" />
                  <span>Register is OPEN (Cashier: {sessionSummary.cashierName})</span>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={() => setActiveTab(activeTab === "summary" ? "movement" : "summary")} className="h-7 text-[11px]">
                  {activeTab === "summary" ? "+ Cash In / Out" : "View Summary"}
                </Button>
              </div>

              {activeTab === "summary" ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl border bg-card">
                      <span className="text-muted-foreground block text-[11px]">Opening Float</span>
                      <span className="font-mono text-sm font-bold">{formatCurrency(sessionSummary.openingCash)}</span>
                    </div>
                    <div className="p-3 rounded-xl border bg-card">
                      <span className="text-muted-foreground block text-[11px]">Cash Sales</span>
                      <span className="font-mono text-sm font-bold text-emerald-600">{formatCurrency(sessionSummary.cashSalesTotal)}</span>
                    </div>
                    <div className="p-3 rounded-xl border bg-card">
                      <span className="text-muted-foreground block text-[11px]">Card Sales</span>
                      <span className="font-mono text-sm font-bold">{formatCurrency(sessionSummary.cardSalesTotal)}</span>
                    </div>
                    <div className="p-3 rounded-xl border bg-card">
                      <span className="text-muted-foreground block text-[11px]">UPI Sales</span>
                      <span className="font-mono text-sm font-bold">{formatCurrency(sessionSummary.upiSalesTotal)}</span>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl border bg-muted/20 space-y-2">
                    <div className="flex justify-between">
                      <span>Expected Drawer Cash:</span>
                      <span className="font-mono font-bold text-foreground text-sm">{formatCurrency(sessionSummary.expectedCash)}</span>
                    </div>

                    <div className="space-y-1 pt-2 border-t">
                      <label className="font-semibold">Actual Closing Cash (₹) *</label>
                      <Input
                        type="number"
                        value={closingCash}
                        onChange={(e) => setClosingCash(parseFloat(e.target.value) || 0)}
                        className="h-9 font-mono font-bold text-xs"
                      />
                    </div>

                    {closingCash !== sessionSummary.expectedCash && (
                      <div className="flex justify-between font-bold text-amber-600 text-xs pt-1">
                        <span>Drawer Discrepancy:</span>
                        <span>{formatCurrency(closingCash - sessionSummary.expectedCash)}</span>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                /* Cash In / Cash Out Form */
                <form onSubmit={handleAddMovement} className="space-y-3 p-4 rounded-xl border bg-card">
                  <h4 className="font-bold text-foreground">Record Cash In / Cash Out</h4>

                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      variant={movementType === "CASH_IN" ? "emerald" : "outline"}
                      size="sm"
                      onClick={() => setMovementType("CASH_IN")}
                      className="h-8 text-xs gap-1"
                    >
                      <ArrowDownLeft className="h-3.5 w-3.5" /> Cash In
                    </Button>

                    <Button
                      type="button"
                      variant={movementType === "CASH_OUT" ? "destructive" : "outline"}
                      size="sm"
                      onClick={() => setMovementType("CASH_OUT")}
                      className="h-8 text-xs gap-1"
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" /> Cash Out
                    </Button>
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold">Amount (₹) *</label>
                    <Input
                      type="number"
                      value={movementAmount}
                      onChange={(e) => setMovementAmount(parseFloat(e.target.value) || 0)}
                      className="h-9 font-mono text-xs font-bold"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold">Reason Description *</label>
                    <Input
                      type="text"
                      placeholder="e.g. Petty cash withdrawal for store supplies"
                      value={movementReason}
                      onChange={(e) => setMovementReason(e.target.value)}
                      className="h-9 text-xs"
                    />
                  </div>

                  <Button type="submit" variant="emerald" className="w-full h-9 text-xs font-bold">
                    Save Cash Entry
                  </Button>
                </form>
              )}
            </div>
          )}

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
            {sessionSummary && (
              <Button type="button" variant="destructive" onClick={handleCloseRegister} className="gap-1 font-bold text-xs">
                <Lock className="h-3.5 w-3.5" /> Close Register Session
              </Button>
            )}
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}

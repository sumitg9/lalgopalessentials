"use client";

import * as React from "react";
import { PauseCircle, Play, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { POSCartItem } from "@/types/pos.types";
import { formatCurrency } from "@/lib/utils";

interface HeldCartModalProps {
  open: boolean;
  heldCarts: { id: string; customerName: string; itemCount: number; total: number; timestamp: string; items: POSCartItem[] }[];
  onOpenChange: (open: boolean) => void;
  onResume: (holdId: string) => void;
}

export function HeldCartModal({ open, heldCarts, onOpenChange, onResume }: HeldCartModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <PauseCircle className="h-5 w-5 text-amber-500" /> Held POS Carts ({heldCarts.length})
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3 text-xs pt-1 max-h-80 overflow-y-auto">
          {heldCarts.length === 0 ? (
            <p className="text-center py-6 text-muted-foreground">No held carts pending.</p>
          ) : (
            heldCarts.map((h) => (
              <div key={h.id} className="flex items-center justify-between p-3 rounded-xl border bg-card">
                <div>
                  <h4 className="font-bold text-foreground">{h.customerName}</h4>
                  <p className="text-[11px] text-muted-foreground">
                    {h.itemCount} items • Held at {h.timestamp}
                  </p>
                  <span className="font-extrabold text-emerald-600 block mt-1">{formatCurrency(h.total)}</span>
                </div>

                <Button
                  type="button"
                  variant="emerald"
                  size="sm"
                  onClick={() => {
                    onResume(h.id);
                    onOpenChange(false);
                  }}
                  className="gap-1 text-xs font-bold"
                >
                  <Play className="h-3.5 w-3.5" /> Resume
                </Button>
              </div>
            ))
          )}
        </div>

        <DialogFooter className="pt-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

"use client";

import * as React from "react";
import { Plus, Trash2, ArrowRight, CheckCircle2, AlertTriangle, Loader2 } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { BulkAdjustmentRow } from "@/types/inventory.types";

interface BulkAdjustmentFormProps {
  products: { id: string; name: string; sku: string; currentStock: number }[];
  onSubmit: (data: { reason: string; notes?: string; items: BulkAdjustmentRow[] }) => Promise<void>;
  isLoading?: boolean;
}

export function BulkAdjustmentForm({ products, onSubmit, isLoading = false }: BulkAdjustmentFormProps) {
  const [reason, setReason] = React.useState("Monthly Stock Count Audit");
  const [notes, setNotes] = React.useState("");
  const [rows, setRows] = React.useState<BulkAdjustmentRow[]>([]);
  const [selectedProdId, setSelectedProdId] = React.useState("");

  const addRow = () => {
    if (!selectedProdId) return;
    const target = products.find((p) => p.id === selectedProdId);
    if (!target) return;

    if (rows.some((r) => r.productId === selectedProdId)) {
      alert(`Product ${target.name} is already in the adjustment list`);
      return;
    }

    setRows((prev) => [
      ...prev,
      {
        productId: target.id,
        sku: target.sku,
        productName: target.name,
        currentStock: target.currentStock,
        newStock: target.currentStock,
        reason,
      },
    ]);
  };

  const removeRow = (index: number) => {
    setRows((prev) => prev.filter((_, i) => i !== index));
  };

  const updateNewStock = (index: number, val: number) => {
    setRows((prev) => {
      const updated = [...prev];
      updated[index].newStock = val;
      return updated;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (rows.length === 0) {
      alert("Please add at least one product row to perform bulk adjustment");
      return;
    }

    onSubmit({ reason, notes, items: rows });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-5xl mx-auto pb-12">
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-bold">Bulk Physical Stock Adjustment Workspace</CardTitle>
          <CardDescription className="text-xs">Reconcile multiple product stock levels simultaneously following physical inventory audits</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-semibold">Audit Reason Category *</label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full h-10 rounded-lg border bg-background px-3 text-xs text-foreground focus:outline-none"
              >
                <option value="Monthly Stock Count Audit">Monthly Stock Count Audit</option>
                <option value="Annual Stocktake Audit">Annual Stocktake Audit</option>
                <option value="Damaged Goods Clearance">Damaged Goods Clearance</option>
                <option value="Opening Balance Setup">Opening Balance Setup</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold">General Audit Notes</label>
              <Input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Auditor name, shift details, or stocktake batch ID..."
                className="h-10 text-xs"
              />
            </div>
          </div>

          {/* Add Product Selector Bar */}
          <div className="flex items-center gap-3 pt-2">
            <select
              value={selectedProdId}
              onChange={(e) => setSelectedProdId(e.target.value)}
              className="flex-1 h-9 rounded-lg border bg-background px-3 text-xs text-foreground focus:outline-none"
            >
              <option value="">Select product to add to audit list...</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku}) — Current: {p.currentStock}
                </option>
              ))}
            </select>

            <Button type="button" variant="outline" size="sm" onClick={addRow} className="gap-1 text-xs h-9">
              <Plus className="h-4 w-4" /> Add Row
            </Button>
          </div>

          {/* Bulk Items Table */}
          <div className="rounded-lg border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead className="text-xs">Product SKU</TableHead>
                  <TableHead className="text-xs text-right">Current Stock</TableHead>
                  <TableHead className="text-xs text-right">Audited New Stock</TableHead>
                  <TableHead className="text-xs text-right">Variance</TableHead>
                  <TableHead className="text-xs text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-xs text-muted-foreground py-8">
                      No products added to audit workspace yet. Select a product above.
                    </TableCell>
                  </TableRow>
                ) : (
                  rows.map((row, idx) => {
                    const diff = row.newStock - row.currentStock;
                    return (
                      <TableRow key={idx}>
                        <TableCell className="font-semibold text-xs">
                          {row.productName} <span className="font-mono text-muted-foreground ml-1">({row.sku})</span>
                        </TableCell>
                        <TableCell className="text-right text-xs font-bold">{row.currentStock}</TableCell>
                        <TableCell className="text-right">
                          <Input
                            type="number"
                            value={row.newStock}
                            onChange={(e) => updateNewStock(idx, parseFloat(e.target.value) || 0)}
                            className="h-8 w-28 text-right text-xs font-extrabold text-emerald-600 ml-auto"
                          />
                        </TableCell>
                        <TableCell className={`text-right text-xs font-extrabold ${diff < 0 ? "text-red-500" : diff > 0 ? "text-emerald-600" : "text-muted-foreground"}`}>
                          {diff > 0 ? `+${diff}` : diff}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button type="button" variant="ghost" size="sm" onClick={() => removeRow(idx)} className="h-7 px-2 text-destructive">
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t">
            <Button type="submit" disabled={isLoading || rows.length === 0} variant="emerald" className="h-10 px-6 font-bold text-xs">
              {isLoading ? (
                <div className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Processing Bulk Adjustments...</span>
                </div>
              ) : (
                `Execute ${rows.length} Stock Adjustments`
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}

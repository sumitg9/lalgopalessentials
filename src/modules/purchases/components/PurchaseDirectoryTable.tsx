"use client";

import * as React from "react";
import { Package, Calendar, User, Search, Eye, Layers } from "lucide-react";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { formatCurrency, formatDate } from "@/lib/utils";
import { CenteredLoader } from "@/components/ui/loading-spinner";

interface PurchaseItemDto {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  unitCost: number;
  total: number;
}

interface PurchaseDto {
  id: string;
  invoiceNumber: string;
  supplierName: string;
  supplierPhone: string;
  purchaseDate: Date | string;
  total: number;
  status: string;
  itemCount: number;
  batchesCreatedCount: number;
  items: PurchaseItemDto[];
}

interface PurchaseDirectoryTableProps {
  purchases: PurchaseDto[];
  isLoading?: boolean;
}

export function PurchaseDirectoryTable({ purchases, isLoading = false }: PurchaseDirectoryTableProps) {
  const [search, setSearch] = React.useState("");
  const [selectedPurchase, setSelectedPurchase] = React.useState<PurchaseDto | null>(null);

  const filtered = React.useMemo(() => {
    return purchases.filter((p) => {
      const q = search.toLowerCase();
      return (
        p.invoiceNumber.toLowerCase().includes(q) ||
        p.supplierName.toLowerCase().includes(q) ||
        p.items.some((i) => i.productName.toLowerCase().includes(q) || i.sku.toLowerCase().includes(q))
      );
    });
  }, [purchases, search]);

  return (
    <div className="space-y-4">
      {/* Search Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card p-3.5 rounded-xl border">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search invoice #, supplier, or product..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 text-xs"
          />
        </div>
        <div className="text-xs text-muted-foreground">
          Showing <strong>{filtered.length}</strong> of {purchases.length} purchase receipts
        </div>
      </div>

      <div className="rounded-xl border bg-card overflow-hidden shadow-xs">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40">
              <TableHead className="text-xs">Invoice #</TableHead>
              <TableHead className="text-xs">Supplier</TableHead>
              <TableHead className="text-xs">Purchase Date</TableHead>
              <TableHead className="text-xs">Products & Inward Qty</TableHead>
              <TableHead className="text-xs text-right">Total Inward Cost</TableHead>
              <TableHead className="text-xs text-center">FIFO Batches</TableHead>
              <TableHead className="text-xs text-center">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="py-12">
                  <CenteredLoader label="Loading purchase inward records..." sublabel="Fetching purchase ledger" />
                </TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12 text-sm text-muted-foreground">
                  No purchase records found. Record a purchase order to create stock batches.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((p) => (
                <TableRow key={p.id} className="hover:bg-muted/30 transition-colors">
                  <TableCell className="font-bold text-xs font-mono text-foreground flex items-center gap-1.5">
                    <Package className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>{p.invoiceNumber}</span>
                  </TableCell>
                  <TableCell className="text-xs">
                    <div className="font-semibold text-slate-800">{p.supplierName}</div>
                    <div className="text-[10px] text-muted-foreground">{p.supplierPhone}</div>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDate(p.purchaseDate)}
                  </TableCell>
                  <TableCell className="text-xs space-y-0.5">
                    {p.items.slice(0, 2).map((item, idx) => (
                      <div key={idx} className="text-[11px] text-slate-700">
                        • {item.productName}: <strong>{item.quantity}</strong> @ ₹{item.unitCost}
                      </div>
                    ))}
                    {p.items.length > 2 && (
                      <span className="text-[10px] text-emerald-600 font-semibold">
                        +{p.items.length - 2} more items
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-xs text-right font-extrabold font-mono text-emerald-600">
                    {formatCurrency(p.total)}
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge variant="outline" className="text-[10px] gap-1 font-mono">
                      <Layers className="h-3 w-3 text-emerald-600" />
                      <span>{p.batchesCreatedCount} Active</span>
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge
                      variant={p.status === "RECEIVED" ? "emerald" : "outline"}
                      className="text-[10px]"
                    >
                      {p.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

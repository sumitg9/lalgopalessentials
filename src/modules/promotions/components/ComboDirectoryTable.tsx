"use client";

import * as React from "react";
import { PackageCheck, Trash2, Search, Loader2 } from "lucide-react";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { ComboListItem } from "@/types/promotions.types";
import { formatCurrency } from "@/lib/utils";
import { CenteredLoader } from "@/components/ui/loading-spinner";

interface ComboDirectoryTableProps {
  items: ComboListItem[];
  isLoading?: boolean;
  onToggleStatus?: (comboId: string, isActive: boolean) => Promise<void>;
  onDelete?: (comboId: string) => Promise<void>;
}

export function ComboDirectoryTable({
  items,
  isLoading = false,
  onToggleStatus,
  onDelete,
}: ComboDirectoryTableProps) {
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");
  const [togglingId, setTogglingId] = React.useState<string | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  const filteredItems = React.useMemo(() => {
    return items.filter((item) => {
      const matchesSearch =
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.sku.toLowerCase().includes(search.toLowerCase());
      if (!matchesSearch) return false;
      if (statusFilter === "ACTIVE") return item.isActive;
      if (statusFilter === "INACTIVE") return !item.isActive;
      return true;
    });
  }, [items, search, statusFilter]);

  const handleToggle = async (comboId: string, currentStatus: boolean) => {
    if (!onToggleStatus) return;
    setTogglingId(comboId);
    try {
      await onToggleStatus(comboId, !currentStatus);
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (comboId: string, name: string) => {
    if (!onDelete) return;
    if (!confirm(`Are you sure you want to delete combo bundle "${name}"?`)) return;
    setDeletingId(comboId);
    try {
      await onDelete(comboId);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Search & Filter Header Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card p-3.5 rounded-xl border">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search combo bundle / SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 text-xs"
          />
        </div>

        <div className="flex items-center gap-1.5 w-full sm:w-auto">
          <Button
            type="button"
            size="sm"
            variant={statusFilter === "ALL" ? "default" : "outline"}
            onClick={() => setStatusFilter("ALL")}
            className="text-xs h-8 px-3"
          >
            All ({items.length})
          </Button>
          <Button
            type="button"
            size="sm"
            variant={statusFilter === "ACTIVE" ? "emerald" : "outline"}
            onClick={() => setStatusFilter("ACTIVE")}
            className="text-xs h-8 px-3"
          >
            Active ({items.filter((i) => i.isActive).length})
          </Button>
          <Button
            type="button"
            size="sm"
            variant={statusFilter === "INACTIVE" ? "destructive" : "outline"}
            onClick={() => setStatusFilter("INACTIVE")}
            className="text-xs h-8 px-3"
          >
            Inactive ({items.filter((i) => !i.isActive).length})
          </Button>
        </div>
      </div>

      <div className="rounded-xl border bg-card overflow-hidden shadow-xs">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40">
              <TableHead className="text-xs">Combo Name</TableHead>
              <TableHead className="text-xs">SKU</TableHead>
              <TableHead className="text-xs">Bundle Items</TableHead>
              <TableHead className="text-xs text-right">Bundle Price</TableHead>
              <TableHead className="text-xs text-center">Active Status</TableHead>
              <TableHead className="text-xs text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="py-12">
                  <CenteredLoader label="Loading combo bundles..." sublabel="Fetching product bundles from database" />
                </TableCell>
              </TableRow>
            ) : filteredItems.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-12 text-sm text-muted-foreground">
                  No combo bundles match your filter.
                </TableCell>
              </TableRow>
            ) : (
              filteredItems.map((item) => (
                <TableRow key={item.id} className="hover:bg-muted/30 transition-colors">
                  <TableCell className="font-bold text-xs text-foreground flex items-center gap-1.5">
                    <PackageCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>{item.name}</span>
                  </TableCell>
                  <TableCell className="text-xs font-mono text-muted-foreground">{item.sku}</TableCell>
                  <TableCell className="text-xs space-y-0.5">
                    {item.items.map((it, idx) => (
                      <div key={idx} className="text-[11px] text-slate-700">
                        • {it.productName} <strong className="font-mono text-emerald-700">x{it.quantity}</strong>
                      </div>
                    ))}
                  </TableCell>
                  <TableCell className="text-xs text-right font-extrabold text-emerald-600 font-mono">
                    {formatCurrency(item.price)}
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-2">
                      <Switch
                        checked={item.isActive}
                        onCheckedChange={() => handleToggle(item.id, item.isActive)}
                        disabled={togglingId === item.id}
                        title={item.isActive ? "Click to disable combo" : "Click to enable combo"}
                      />
                      <span className={`text-[11px] font-bold ${item.isActive ? "text-emerald-600" : "text-slate-400"}`}>
                        {item.isActive ? "ON" : "OFF"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(item.id, item.name)}
                      disabled={deletingId === item.id}
                      className="h-7 w-7 p-0 text-rose-500 hover:text-rose-700 hover:bg-rose-50"
                      title="Delete combo"
                    >
                      {deletingId === item.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </Button>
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

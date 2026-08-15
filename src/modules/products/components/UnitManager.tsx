"use client";

import * as React from "react";
import { Ruler, Plus, Edit, Trash2, Loader2 } from "lucide-react";
import { CenteredLoader } from "@/components/ui/loading-spinner";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export interface UnitItem {
  id: string;
  name: string;
  shortName: string;
  decimalAllowed: boolean;
  isActive: boolean;
  _count?: { products: number };
}

interface UnitManagerProps {
  units: UnitItem[];
  isLoading?: boolean;
  onSaveUnit: (data: { id?: string; name: string; shortName: string; decimalAllowed: boolean; isActive: boolean }) => Promise<void>;
  onDeleteUnit: (id: string, name: string) => Promise<void>;
}

export function UnitManager({ units, isLoading = false, onSaveUnit, onDeleteUnit }: UnitManagerProps) {
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingUnit, setEditingUnit] = React.useState<UnitItem | null>(null);

  const [name, setName] = React.useState("");
  const [shortName, setShortName] = React.useState("");
  const [decimalAllowed, setDecimalAllowed] = React.useState(false);
  const [isActive, setIsActive] = React.useState(true);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const openCreate = () => {
    setEditingUnit(null);
    setName("");
    setShortName("");
    setDecimalAllowed(false);
    setIsActive(true);
    setErrorMessage(null);
    setDialogOpen(true);
  };

  const openEdit = (u: UnitItem) => {
    setEditingUnit(u);
    setName(u.name);
    setShortName(u.shortName);
    setDecimalAllowed(u.decimalAllowed);
    setIsActive(u.isActive);
    setErrorMessage(null);
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !shortName.trim()) return;

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      await onSaveUnit({ id: editingUnit?.id, name, shortName, decimalAllowed, isActive });
      setDialogOpen(false);
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to save unit");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div>
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <Ruler className="h-5 w-5 text-emerald-600" /> Units of Measurement
              {isLoading && <Loader2 className="h-4 w-4 animate-spin text-emerald-600 ml-2" />}
            </CardTitle>
            <CardDescription className="text-xs">Configure product measurement units (KG, PCS, LTR)</CardDescription>
          </div>
          <Button variant="emerald" size="sm" onClick={openCreate} className="gap-1.5 text-xs font-semibold">
            <Plus className="h-4 w-4" /> Add Unit
          </Button>
        </CardHeader>
        <CardContent className="pt-4">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="text-xs">Unit Name</TableHead>
                <TableHead className="text-xs">Short Code</TableHead>
                <TableHead className="text-xs">Allow Decimals</TableHead>
                <TableHead className="text-xs">Assigned Products</TableHead>
                <TableHead className="text-xs text-right">Status</TableHead>
                <TableHead className="text-xs text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-8">
                    <CenteredLoader label="Loading measurement units..." sublabel="Fetching unit codes (KG, PCS, LTR) from database" />
                  </TableCell>
                </TableRow>
              ) : units.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-xs text-muted-foreground">
                    No measurement units created yet.
                  </TableCell>
                </TableRow>
              ) : (
                units.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="font-semibold text-xs text-foreground">{u.name}</TableCell>
                    <TableCell className="font-mono text-xs text-emerald-700 dark:text-emerald-400 font-bold">{u.shortName}</TableCell>
                    <TableCell className="text-xs font-medium">{u.decimalAllowed ? "Allowed (e.g. 1.5 KG)" : "Integers Only (e.g. 2 PCS)"}</TableCell>
                    <TableCell className="text-xs">{u._count?.products || 0} Products</TableCell>
                    <TableCell className="text-right">
                      <Badge variant={u.isActive ? "success" : "destructive"}>
                        {u.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(u)} className="h-7 px-2">
                          <Edit className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => onDeleteUnit(u.id, u.name)} className="h-7 px-2 text-destructive">
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              {editingUnit ? "Edit Unit of Measurement" : "Add New Measurement Unit"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 text-xs pt-2">
            {errorMessage && (
              <p className="text-red-500 text-xs bg-destructive/15 p-2 rounded border border-destructive/30">{errorMessage}</p>
            )}

            <div className="space-y-1.5">
              <label className="font-semibold">Full Unit Name *</label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Kilogram, Piece, Pack" required className="h-9 text-xs" />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold">Short Code *</label>
              <Input value={shortName} onChange={(e) => setShortName(e.target.value)} placeholder="e.g. KG, PCS, PACK" required className="h-9 text-xs font-mono uppercase" />
            </div>

            <label className="flex items-center gap-2 cursor-pointer font-medium pt-1">
              <input type="checkbox" checked={decimalAllowed} onChange={(e) => setDecimalAllowed(e.target.checked)} className="rounded border-muted text-emerald-600" />
              <span>Allow Decimal Quantities (e.g. 1.500 KG)</span>
            </label>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting} variant="emerald">
                {isSubmitting ? "Saving..." : "Save Unit"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

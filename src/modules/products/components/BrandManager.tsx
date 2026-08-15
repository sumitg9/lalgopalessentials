"use client";

import * as React from "react";
import { Tags, Plus, Edit, Trash2, Loader2 } from "lucide-react";
import { CenteredLoader } from "@/components/ui/loading-spinner";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export interface BrandItem {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  isActive: boolean;
  _count?: { products: number };
}

interface BrandManagerProps {
  brands: BrandItem[];
  isLoading?: boolean;
  onSaveBrand: (data: { id?: string; name: string; description?: string; isActive: boolean }) => Promise<void>;
  onDeleteBrand: (id: string, name: string) => Promise<void>;
}

export function BrandManager({ brands, isLoading = false, onSaveBrand, onDeleteBrand }: BrandManagerProps) {
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingBrand, setEditingBrand] = React.useState<BrandItem | null>(null);

  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [isActive, setIsActive] = React.useState(true);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const openCreate = () => {
    setEditingBrand(null);
    setName("");
    setDescription("");
    setIsActive(true);
    setErrorMessage(null);
    setDialogOpen(true);
  };

  const openEdit = (brand: BrandItem) => {
    setEditingBrand(brand);
    setName(brand.name);
    setDescription(brand.description || "");
    setIsActive(brand.isActive);
    setErrorMessage(null);
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      await onSaveBrand({ id: editingBrand?.id, name, description, isActive });
      setDialogOpen(false);
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to save brand");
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
              <Tags className="h-5 w-5 text-emerald-600" /> Brand Directory
              {isLoading && <Loader2 className="h-4 w-4 animate-spin text-emerald-600 ml-2" />}
            </CardTitle>
            <CardDescription className="text-xs">Manage product brands and manufacturers</CardDescription>
          </div>
          <Button variant="emerald" size="sm" onClick={openCreate} className="gap-1.5 text-xs font-semibold">
            <Plus className="h-4 w-4" /> Add Brand
          </Button>
        </CardHeader>
        <CardContent className="pt-4">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="text-xs">Brand Name</TableHead>
                <TableHead className="text-xs">Slug</TableHead>
                <TableHead className="text-xs">Assigned Products</TableHead>
                <TableHead className="text-xs text-right">Status</TableHead>
                <TableHead className="text-xs text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-8">
                    <CenteredLoader label="Loading brand directory..." sublabel="Fetching manufacturer records from database" />
                  </TableCell>
                </TableRow>
              ) : brands.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-xs text-muted-foreground">
                    No brands created yet.
                  </TableCell>
                </TableRow>
              ) : (
                brands.map((b) => (
                  <TableRow key={b.id}>
                    <TableCell className="font-semibold text-xs text-foreground">{b.name}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{b.slug}</TableCell>
                    <TableCell className="text-xs">{b._count?.products || 0} Products</TableCell>
                    <TableCell className="text-right">
                      <Badge variant={b.isActive ? "success" : "destructive"}>
                        {b.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(b)} className="h-7 px-2">
                          <Edit className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => onDeleteBrand(b.id, b.name)} className="h-7 px-2 text-destructive">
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
              {editingBrand ? "Edit Brand" : "Add New Brand"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 text-xs pt-2">
            {errorMessage && (
              <p className="text-red-500 text-xs bg-destructive/15 p-2 rounded border border-destructive/30">{errorMessage}</p>
            )}

            <div className="space-y-1.5">
              <label className="font-semibold">Brand Name *</label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Amul, Fortune" required className="h-9 text-xs" />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                placeholder="Brand notes..."
                className="w-full rounded-lg border bg-background p-2 text-xs text-foreground focus:outline-none"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting} variant="emerald">
                {isSubmitting ? "Saving..." : "Save Brand"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

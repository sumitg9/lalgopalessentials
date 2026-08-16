"use client";

import * as React from "react";
import { FolderTree, Plus, Edit, Trash2, ChevronRight, Folder, Loader2, AlertTriangle } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { CenteredLoader } from "@/components/ui/loading-spinner";

export interface CategoryTreeItem {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  parentId?: string | null;
  isActive: boolean;
  parent?: { name: string } | null;
  children?: CategoryTreeItem[];
  _count?: { products: number };
}

interface CategoryTreeProps {
  categories: CategoryTreeItem[];
  isLoading?: boolean;
  onSaveCategory: (data: { id?: string; name: string; description?: string; parentId?: string; isActive: boolean }) => Promise<void>;
  onDeleteCategory: (id: string, name: string) => Promise<void>;
}

export function CategoryTree({ categories, isLoading = false, onSaveCategory, onDeleteCategory }: CategoryTreeProps) {
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingCategory, setEditingCategory] = React.useState<CategoryTreeItem | null>(null);

  // Delete Confirmation State
  const [deleteModalOpen, setDeleteModalOpen] = React.useState(false);
  const [categoryToDelete, setCategoryToDelete] = React.useState<CategoryTreeItem | null>(null);
  const [isDeleting, setIsDeleting] = React.useState(false);

  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [parentId, setParentId] = React.useState("");
  const [isActive, setIsActive] = React.useState(true);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const openCreate = (defaultParentId?: string) => {
    setEditingCategory(null);
    setName("");
    setDescription("");
    setParentId(defaultParentId || "");
    setIsActive(true);
    setErrorMessage(null);
    setDialogOpen(true);
  };

  const openEdit = (cat: CategoryTreeItem) => {
    setEditingCategory(cat);
    setName(cat.name);
    setDescription(cat.description || "");
    setParentId(cat.parentId || "");
    setIsActive(cat.isActive);
    setErrorMessage(null);
    setDialogOpen(true);
  };

  const openDeleteConfirm = (cat: CategoryTreeItem) => {
    setCategoryToDelete(cat);
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!categoryToDelete) return;
    setIsDeleting(true);
    try {
      await onDeleteCategory(categoryToDelete.id, categoryToDelete.name);
      setDeleteModalOpen(false);
      setCategoryToDelete(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      await onSaveCategory({
        id: editingCategory?.id,
        name,
        description,
        parentId: parentId || undefined,
        isActive,
      });
      setDialogOpen(false);
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to save category");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Build top-level root categories (where parentId is null)
  const rootCategories = categories.filter((c) => !c.parentId);

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div>
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <FolderTree className="h-5 w-5 text-emerald-600" /> Category Hierarchy
              {isLoading && <Loader2 className="h-4 w-4 animate-spin text-emerald-600 ml-2" />}
            </CardTitle>
            <CardDescription className="text-xs">Hierarchical product categories and sub-categories</CardDescription>
          </div>
          <Button variant="emerald" size="sm" onClick={() => openCreate()} className="gap-1.5 text-xs font-semibold">
            <Plus className="h-4 w-4" /> Add Root Category
          </Button>
        </CardHeader>
        <CardContent className="pt-4">
          {isLoading ? (
            <CenteredLoader label="Loading category hierarchy..." sublabel="Fetching root and subcategories from database" />
          ) : rootCategories.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-8">No categories created yet.</p>
          ) : (
            <div className="space-y-2 text-xs">
              {rootCategories.map((root) => {
                const childItems = categories.filter((c) => c.parentId === root.id);
                return (
                  <div key={root.id} className="rounded-xl border bg-card p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 font-semibold text-foreground">
                        <Folder className="h-4 w-4 text-emerald-600" />
                        <span>{root.name}</span>
                        <Badge variant="outline" className="text-[10px] py-0">{root._count?.products || 0} Products</Badge>
                      </div>

                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openCreate(root.id)} className="h-7 text-[11px] gap-1 text-emerald-600">
                          <Plus className="h-3 w-3" /> Subcategory
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => openEdit(root)} className="h-7 px-2" title="Edit category">
                          <Edit className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => openDeleteConfirm(root)} className="h-7 px-2 text-destructive hover:bg-rose-50" title="Delete category">
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>

                    {/* Subcategories list */}
                    {childItems.length > 0 && (
                      <div className="pl-6 space-y-1.5 border-l-2 border-emerald-500/30 ml-2 pt-1">
                        {childItems.map((child) => (
                          <div key={child.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/40 hover:bg-muted transition-colors">
                            <div className="flex items-center gap-2">
                              <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                              <span className="font-medium text-foreground">{child.name}</span>
                              <Badge variant="outline" className="text-[9px] py-0">{child._count?.products || 0} Products</Badge>
                            </div>
                            <div className="flex items-center gap-1">
                              <Button variant="ghost" size="sm" onClick={() => openEdit(child)} className="h-6 px-1.5" title="Edit subcategory">
                                <Edit className="h-3 w-3" />
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => openDeleteConfirm(child)} className="h-6 px-1.5 text-destructive hover:bg-rose-50" title="Delete subcategory">
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Category Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              {editingCategory ? "Edit Category" : "Add New Category"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 text-xs pt-2">
            {errorMessage && (
              <p className="text-red-500 text-xs bg-destructive/15 p-2 rounded border border-destructive/30">{errorMessage}</p>
            )}

            <div className="space-y-1.5">
              <label className="font-semibold">Category Name *</label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Grocery, Dairy" required className="h-9 text-xs" />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold">Parent Category (Optional)</label>
              <select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="w-full h-9 rounded-lg border bg-background px-3 text-xs text-foreground focus:outline-none"
              >
                <option value="">None (Top-Level Root Category)</option>
                {categories
                  .filter((c) => c.id !== editingCategory?.id)
                  .map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                placeholder="Category notes..."
                className="w-full rounded-lg border bg-background p-2 text-xs text-foreground focus:outline-none"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting} variant="emerald">
                {isSubmitting ? "Saving..." : "Save Category"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2 text-rose-600">
              <AlertTriangle className="h-5 w-5" />
              <span>Delete Category</span>
            </DialogTitle>
            <DialogDescription className="text-xs pt-1 text-slate-600">
              Are you sure you want to delete category <strong>&quot;{categoryToDelete?.name}&quot;</strong>?
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 space-y-1 text-xs text-amber-900">
            <p className="font-bold">What happens upon deletion:</p>
            <ul className="list-disc list-inside space-y-0.5 text-[11px] text-amber-800">
              <li>
                <strong>{categoryToDelete?._count?.products || 0} product(s)</strong> assigned to this category will be safely unassigned (set to Uncategorized).
              </li>
              <li>Any subcategories will be detached and promoted to top-level categories.</li>
            </ul>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDeleteModalOpen(false)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="gap-1 font-bold text-xs"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Deleting...</span>
                </>
              ) : (
                <span>Delete Category</span>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

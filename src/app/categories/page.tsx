"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import { CategoryTree, CategoryTreeItem } from "@/modules/products/components/CategoryTree";
import {
  listCategoriesAction,
  createCategoryAction,
  updateCategoryAction,
  deleteCategoryAction,
} from "@/modules/products/actions/category.actions";
import { useToast } from "@/components/ui/toast";

export default function CategoriesPage() {
  const { data: session } = useSession();
  const { addToast } = useToast();
  const [categories, setCategories] = React.useState<CategoryTreeItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const storeId = (session?.user as any)?.storeId || "cmsu2u68y0000r6yo5x12tu79";

  const fetchCategories = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const list = await listCategoriesAction(storeId);
      setCategories(list as unknown as CategoryTreeItem[]);
    } catch (_err) {
      setCategories([]);
    } finally {
      setIsLoading(false);
    }
  }, [storeId]);

  React.useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const handleSaveCategory = async (data: {
    id?: string;
    name: string;
    description?: string;
    parentId?: string;
    isActive: boolean;
  }) => {
    try {
      if (data.id) {
        await updateCategoryAction(data.id, storeId, data as any);
        addToast({ type: "success", title: "Category Updated", description: `Category "${data.name}" updated successfully.` });
      } else {
        await createCategoryAction(storeId, data as any);
        addToast({ type: "success", title: "Category Created", description: `Category "${data.name}" created successfully.` });
      }
      fetchCategories();
    } catch (err: any) {
      addToast({ type: "error", title: "Save Failed", description: err.message || "Failed to save category" });
      throw err;
    }
  };

  const handleDeleteCategory = async (id: string, name: string) => {
    try {
      await deleteCategoryAction(id);
      addToast({ type: "success", title: "Category Deleted", description: `Category "${name}" removed successfully.` });
      fetchCategories();
    } catch (err: any) {
      addToast({ type: "error", title: "Deletion Failed", description: err.message || `Failed to delete category "${name}"` });
    }
  };

  return (
    <CategoryTree
      categories={categories}
      isLoading={isLoading}
      onSaveCategory={handleSaveCategory}
      onDeleteCategory={handleDeleteCategory}
    />
  );
}

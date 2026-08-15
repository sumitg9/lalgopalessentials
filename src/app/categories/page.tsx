"use client";

import * as React from "react";
import { CategoryTree, CategoryTreeItem } from "@/modules/products/components/CategoryTree";
import {
  listCategoriesAction,
  createCategoryAction,
  updateCategoryAction,
  deleteCategoryAction,
} from "@/modules/products/actions/category.actions";

export default function CategoriesPage() {
  const [categories, setCategories] = React.useState<CategoryTreeItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const storeId = "store_delhi_01";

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

  const handleSaveCategory = async (data: { id?: string; name: string; description?: string; parentId?: string; isActive: boolean }) => {
    if (data.id) {
      await updateCategoryAction(data.id, storeId, data as any);
    } else {
      await createCategoryAction(storeId, data as any);
    }
    fetchCategories();
  };

  const handleDeleteCategory = async (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete category "${name}"?`)) {
      await deleteCategoryAction(id);
      fetchCategories();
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

"use server";

import { CategoryService } from "../services/category.service";
import { CategoryFormValues } from "../validations/product.schema";

export async function listCategoriesAction(storeId: string) {
  return await CategoryService.listCategories(storeId);
}

export async function createCategoryAction(storeId: string, input: CategoryFormValues) {
  return await CategoryService.createCategory(storeId, input);
}

export async function updateCategoryAction(id: string, storeId: string, input: CategoryFormValues) {
  return await CategoryService.updateCategory(id, storeId, input);
}

export async function deleteCategoryAction(id: string) {
  return await CategoryService.deleteCategory(id);
}

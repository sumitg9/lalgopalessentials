"use server";

import { ProductService } from "../services/product.service";
import { ProductFormValues } from "../validations/product.schema";
import { ProductFilterParams } from "@/types/product.types";
import { revalidatePath } from "next/cache";

export async function listProductsAction(storeId: string, params: ProductFilterParams) {
  return await ProductService.listProducts(storeId, params);
}

export async function getProductByIdAction(id: string, storeId: string) {
  return await ProductService.getProductById(id, storeId);
}

export async function createProductAction(storeId: string, userId: string, input: ProductFormValues) {
  const result = await ProductService.createProduct(storeId, userId, input);
  revalidatePath("/products");
  revalidatePath("/pos");
  return result;
}

export async function updateProductAction(id: string, storeId: string, userId: string, input: ProductFormValues) {
  const result = await ProductService.updateProduct(id, storeId, userId, input);
  revalidatePath("/products");
  revalidatePath(`/products/${id}`);
  revalidatePath("/pos");
  return result;
}

export async function deleteProductAction(id: string, storeId: string, userId: string) {
  const result = await ProductService.deleteProduct(id, storeId, userId);
  revalidatePath("/products");
  revalidatePath("/pos");
  return result;
}

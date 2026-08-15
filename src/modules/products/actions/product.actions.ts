"use server";

import { ProductService } from "../services/product.service";
import { ProductFormValues } from "../validations/product.schema";
import { ProductFilterParams } from "@/types/product.types";

export async function listProductsAction(storeId: string, params: ProductFilterParams) {
  return await ProductService.listProducts(storeId, params);
}

export async function getProductByIdAction(id: string, storeId: string) {
  return await ProductService.getProductById(id, storeId);
}

export async function createProductAction(storeId: string, userId: string, input: ProductFormValues) {
  return await ProductService.createProduct(storeId, userId, input);
}

export async function updateProductAction(id: string, storeId: string, userId: string, input: ProductFormValues) {
  return await ProductService.updateProduct(id, storeId, userId, input);
}

export async function deleteProductAction(id: string, storeId: string, userId: string) {
  return await ProductService.deleteProduct(id, storeId, userId);
}

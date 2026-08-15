"use server";

import { BrandService } from "../services/brand.service";
import { BrandFormValues } from "../validations/product.schema";

export async function listBrandsAction(storeId: string) {
  return await BrandService.listBrands(storeId);
}

export async function createBrandAction(storeId: string, input: BrandFormValues) {
  return await BrandService.createBrand(storeId, input);
}

export async function updateBrandAction(id: string, input: BrandFormValues) {
  return await BrandService.updateBrand(id, input);
}

export async function deleteBrandAction(id: string) {
  return await BrandService.deleteBrand(id);
}

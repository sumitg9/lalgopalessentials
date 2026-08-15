"use server";

import { SearchService, SearchResultItem } from "@/services/search.service";

/**
 * Server action to globally search products, SKUs, and barcodes across the catalog.
 */
export async function searchGlobalAction(
  query: string,
  storeId?: string
): Promise<SearchResultItem[]> {
  return await SearchService.searchGlobal(query, storeId);
}

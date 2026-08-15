"use server";

import { BarcodeService } from "../services/barcode.service";
import { ScanSource } from "@/types/barcode.types";

export async function resolveBarcodeAction(
  code: string,
  storeId: string,
  source: ScanSource = "hardware"
) {
  return await BarcodeService.resolveBarcode(code, storeId, source);
}

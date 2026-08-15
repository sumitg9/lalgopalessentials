import { BarcodeType } from "@/types/prisma-enums";
import { validateBarcode } from "../validators/checksum-validator";

export interface BarcodeImportRow {
  rowNumber: number;
  sku: string;
  barcode: string;
  type: BarcodeType;
  isPrimary: boolean;
}

export interface BarcodeImportError {
  rowNumber: number;
  sku: string;
  field: string;
  message: string;
}

export class BarcodeImportService {
  /**
   * Validates a batch of raw barcode import rows.
   */
  static validateImportRows(rows: BarcodeImportRow[]): {
    validCount: number;
    errorCount: number;
    errors: BarcodeImportError[];
  } {
    const errors: BarcodeImportError[] = [];
    const seenBarcodes = new Set<string>();

    rows.forEach((row) => {
      if (!row.sku) {
        errors.push({
          rowNumber: row.rowNumber,
          sku: "N/A",
          field: "sku",
          message: "Product SKU is required",
        });
      }

      if (!row.barcode) {
        errors.push({
          rowNumber: row.rowNumber,
          sku: row.sku || "N/A",
          field: "barcode",
          message: "Barcode code string is required",
        });
      } else if (seenBarcodes.has(row.barcode.toLowerCase())) {
        errors.push({
          rowNumber: row.rowNumber,
          sku: row.sku || "N/A",
          field: "barcode",
          message: `Duplicate barcode "${row.barcode}" found in import file`,
        });
      } else {
        seenBarcodes.add(row.barcode.toLowerCase());
        const valRes = validateBarcode(row.barcode, row.type || "CODE128");
        if (!valRes.isValid) {
          errors.push({
            rowNumber: row.rowNumber,
            sku: row.sku || "N/A",
            field: "barcode",
            message: valRes.message || "Invalid barcode format",
          });
        }
      }
    });

    return {
      validCount: rows.length - errors.length,
      errorCount: errors.length,
      errors,
    };
  }

  /**
   * Programmatically generates standard CSV barcode import template content.
   */
  static generateTemplateCSV(): string {
    const headers = ["SKU", "Barcode", "Barcode Type", "Is Primary (true/false)"];
    const sampleRows = [
      "SKU-GRC-001,8901001000011,EAN13,true",
      "SKU-DRY-002,8901001000022,EAN13,true",
    ];
    return [headers.join(","), ...sampleRows].join("\n");
  }
}

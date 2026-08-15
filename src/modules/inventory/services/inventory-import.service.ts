export interface InventoryImportRow {
  rowNumber: number;
  sku: string;
  barcode?: string;
  openingStock: number;
  unitCost: number;
}

export interface InventoryImportError {
  rowNumber: number;
  sku: string;
  field: string;
  message: string;
}

export class InventoryImportService {
  /**
   * Validates opening stock import rows.
   */
  static validateImportRows(rows: InventoryImportRow[]): {
    validCount: number;
    errorCount: number;
    errors: InventoryImportError[];
  } {
    const errors: InventoryImportError[] = [];
    const seenSkus = new Set<string>();

    rows.forEach((row) => {
      if (!row.sku) {
        errors.push({
          rowNumber: row.rowNumber,
          sku: "N/A",
          field: "sku",
          message: "SKU is required",
        });
      } else if (seenSkus.has(row.sku.toLowerCase())) {
        errors.push({
          rowNumber: row.rowNumber,
          sku: row.sku,
          field: "sku",
          message: `Duplicate SKU "${row.sku}" found in import file`,
        });
      } else {
        seenSkus.add(row.sku.toLowerCase());
      }

      if (row.openingStock < 0) {
        errors.push({
          rowNumber: row.rowNumber,
          sku: row.sku || "N/A",
          field: "openingStock",
          message: "Opening stock quantity cannot be negative",
        });
      }

      if (row.unitCost < 0) {
        errors.push({
          rowNumber: row.rowNumber,
          sku: row.sku || "N/A",
          field: "unitCost",
          message: "Unit cost cannot be negative",
        });
      }
    });

    return {
      validCount: rows.length - errors.length,
      errorCount: errors.length,
      errors,
    };
  }

  /**
   * Programmatically generates standard CSV opening stock import template content.
   */
  static generateTemplateCSV(): string {
    const headers = ["SKU", "Barcode", "Opening Stock Quantity", "Unit Cost (₹)"];
    const sampleRows = [
      "SKU-GRC-001,8901001000011,100,450.00",
      "SKU-DRY-002,8901001000022,50,320.00",
    ];
    return [headers.join(","), ...sampleRows].join("\n");
  }
}

import { productSchema } from "../validations/product.schema";

export interface ImportRowData {
  rowNumber: number;
  name: string;
  sku: string;
  barcode?: string;
  category?: string;
  brand?: string;
  unit?: string;
  purchasePrice?: number;
  sellingPrice?: number;
  mrp?: number;
  taxRate?: number;
}

export interface ImportRowError {
  rowNumber: number;
  sku: string;
  field: string;
  message: string;
}

export class ProductImportService {
  /**
   * Validates a batch of raw product import rows and returns row-level validation errors.
   */
  static validateImportRows(rows: ImportRowData[]): {
    validCount: number;
    errorCount: number;
    errors: ImportRowError[];
  } {
    const errors: ImportRowError[] = [];
    const seenSkus = new Set<string>();

    rows.forEach((row) => {
      // Duplicate SKU in same file
      if (row.sku) {
        if (seenSkus.has(row.sku.toLowerCase())) {
          errors.push({
            rowNumber: row.rowNumber,
            sku: row.sku,
            field: "sku",
            message: `Duplicate SKU "${row.sku}" found in import file`,
          });
        } else {
          seenSkus.add(row.sku.toLowerCase());
        }
      }

      // Zod validation check
      const validation = productSchema.safeParse({
        name: row.name,
        sku: row.sku,
        purchasePrice: row.purchasePrice ?? 0,
        sellingPrice: row.sellingPrice ?? 0,
        mrp: row.mrp ?? 0,
        taxRate: row.taxRate ?? 0,
        minimumStock: 5,
        maximumStock: 100,
        reorderQuantity: 10,
        trackInventory: true,
        isActive: true,
      });

      if (!validation.success) {
        validation.error.errors.forEach((err) => {
          errors.push({
            rowNumber: row.rowNumber,
            sku: row.sku || "N/A",
            field: String(err.path[0] || "general"),
            message: err.message,
          });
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
   * Programmatically generates standard CSV template content.
   */
  static generateTemplateCSV(): string {
    const headers = [
      "Product Name",
      "SKU",
      "Barcode",
      "Category",
      "Brand",
      "Unit",
      "Purchase Price",
      "Selling Price",
      "MRP",
      "Tax Rate",
      "Minimum Stock",
      "Maximum Stock",
      "Track Inventory",
    ];

    const sampleRows = [
      'Basmati Rice 5kg,SKU-GRC-001,8901001000011,Grocery,Fortune,Pack,450.00,540.00,580.00,5.0,5,100,true',
      'Pure Cow Ghee 500ml,SKU-DRY-002,8901001000022,Dairy,Amul,Jar,320.00,380.00,400.00,5.0,2,50,true',
    ];

    return [headers.join(","), ...sampleRows].join("\n");
  }
}

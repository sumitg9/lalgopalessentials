import ExcelJS from "exceljs";
import { ProductListItem } from "@/types/product.types";

export class ProductExportService {
  /**
   * Generates a downloadable Excel workbook buffer for the filtered product list.
   */
  static async exportProductsExcel(products: ProductListItem[]): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Lalgopal Essentials POS";
    workbook.created = new Date();

    const sheet = workbook.addWorksheet("Product Catalog");

    // Header styling
    sheet.columns = [
      { header: "Product Name", key: "name", width: 30 },
      { header: "SKU", key: "sku", width: 16 },
      { header: "Primary Barcode", key: "primaryBarcode", width: 18 },
      { header: "Category", key: "categoryName", width: 20 },
      { header: "Brand", key: "brandName", width: 18 },
      { header: "Unit", key: "unitName", width: 10 },
      { header: "Purchase Price (₹)", key: "purchasePrice", width: 18 },
      { header: "Selling Price (₹)", key: "sellingPrice", width: 18 },
      { header: "MRP (₹)", key: "mrp", width: 14 },
      { header: "Tax Rate (%)", key: "taxRate", width: 12 },
      { header: "Status", key: "status", width: 12 },
      { header: "Last Updated", key: "updatedAt", width: 22 },
    ];

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
    headerRow.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF059669" }, // Emerald theme
    };

    products.forEach((p) => {
      sheet.addRow({
        name: p.name,
        sku: p.sku,
        primaryBarcode: p.primaryBarcode || "—",
        categoryName: p.categoryName,
        brandName: p.brandName,
        unitName: p.unitName,
        purchasePrice: p.purchasePrice,
        sellingPrice: p.sellingPrice,
        mrp: p.mrp,
        taxRate: p.taxRate,
        status: p.isActive ? "Active" : "Inactive",
        updatedAt: p.updatedAt,
      });
    });

    return Buffer.from(await workbook.xlsx.writeBuffer());
  }

  /**
   * Generates a CSV formatted string for the product list.
   */
  static exportProductsCSV(products: ProductListItem[]): string {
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
      "Status",
    ];

    const rows = products.map((p) => [
      `"${p.name.replace(/"/g, '""')}"`,
      p.sku,
      p.primaryBarcode || "",
      `"${(p.categoryName || "").replace(/"/g, '""')}"`,
      `"${(p.brandName || "").replace(/"/g, '""')}"`,
      p.unitName,
      p.purchasePrice.toFixed(2),
      p.sellingPrice.toFixed(2),
      p.mrp.toFixed(2),
      p.taxRate.toFixed(2),
      p.isActive ? "Active" : "Inactive",
    ]);

    return [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  }
}

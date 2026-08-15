import ExcelJS from "exceljs";
import { BarcodeListItem } from "@/types/barcode.types";

export class BarcodeExportService {
  /**
   * Generates a downloadable Excel workbook buffer for the barcode catalog.
   */
  static async exportBarcodesExcel(items: BarcodeListItem[]): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Lalgopal Essentials POS";
    workbook.created = new Date();

    const sheet = workbook.addWorksheet("Barcode Directory");

    sheet.columns = [
      { header: "Barcode", key: "barcode", width: 20 },
      { header: "Type", key: "type", width: 14 },
      { header: "Product Name", key: "productName", width: 30 },
      { header: "SKU", key: "sku", width: 16 },
      { header: "Category", key: "categoryName", width: 20 },
      { header: "Brand", key: "brandName", width: 18 },
      { header: "Selling Price (₹)", key: "sellingPrice", width: 18 },
      { header: "Primary Barcode", key: "isPrimary", width: 16 },
      { header: "Status", key: "status", width: 12 },
      { header: "Created At", key: "createdAt", width: 22 },
    ];

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
    headerRow.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF059669" }, // Emerald theme
    };

    items.forEach((item) => {
      sheet.addRow({
        barcode: item.barcode,
        type: item.type,
        productName: item.productName,
        sku: item.sku,
        categoryName: item.categoryName || "Uncategorized",
        brandName: item.brandName || "General",
        sellingPrice: item.sellingPrice,
        isPrimary: item.isPrimary ? "Yes" : "No",
        status: item.isActive ? "Active" : "Inactive",
        createdAt: item.createdAt,
      });
    });

    return Buffer.from(await workbook.xlsx.writeBuffer());
  }

  /**
   * Generates a CSV formatted string for the barcode catalog.
   */
  static exportBarcodesCSV(items: BarcodeListItem[]): string {
    const headers = [
      "Barcode",
      "Type",
      "Product Name",
      "SKU",
      "Category",
      "Brand",
      "Selling Price",
      "Primary",
      "Status",
    ];

    const rows = items.map((i) => [
      `"${i.barcode}"`,
      i.type,
      `"${i.productName.replace(/"/g, '""')}"`,
      i.sku,
      `"${(i.categoryName || "").replace(/"/g, '""')}"`,
      `"${(i.brandName || "").replace(/"/g, '""')}"`,
      i.sellingPrice.toFixed(2),
      i.isPrimary ? "Yes" : "No",
      i.isActive ? "Active" : "Inactive",
    ]);

    return [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  }
}

import ExcelJS from "exceljs";
import { InventoryListItem } from "@/types/inventory.types";

export class InventoryExportService {
  /**
   * Generates a downloadable Excel workbook buffer for inventory stock levels & valuation.
   */
  static async exportInventoryExcel(items: InventoryListItem[]): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Lalgopal Essentials POS";
    workbook.created = new Date();

    const sheet = workbook.addWorksheet("Inventory Valuation");

    sheet.columns = [
      { header: "Product Name", key: "productName", width: 28 },
      { header: "SKU", key: "sku", width: 16 },
      { header: "Barcode", key: "primaryBarcode", width: 18 },
      { header: "Category", key: "categoryName", width: 20 },
      { header: "Store", key: "storeName", width: 18 },
      { header: "Physical On Hand", key: "quantity", width: 16 },
      { header: "Reserved Stock", key: "reservedQuantity", width: 16 },
      { header: "Available Stock", key: "availableQuantity", width: 16 },
      { header: "Unit", key: "unitName", width: 10 },
      { header: "Min Threshold", key: "minimumStock", width: 14 },
      { header: "Stock Status", key: "status", width: 14 },
      { header: "Avg Cost (₹)", key: "averageCost", width: 16 },
      { header: "Selling Price (₹)", key: "sellingPrice", width: 16 },
      { header: "Valuation Value (₹)", key: "inventoryValue", width: 20 },
      { header: "Last Updated", key: "updatedAt", width: 22 },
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
        productName: item.productName,
        sku: item.sku,
        primaryBarcode: item.primaryBarcode || "—",
        categoryName: item.categoryName || "Uncategorized",
        storeName: item.storeName,
        quantity: item.quantity,
        reservedQuantity: item.reservedQuantity,
        availableQuantity: item.availableQuantity,
        unitName: item.unitName,
        minimumStock: item.minimumStock,
        status: item.status.replace(/_/g, " "),
        averageCost: item.averageCost,
        sellingPrice: item.sellingPrice,
        inventoryValue: item.inventoryValue,
        updatedAt: item.updatedAt,
      });
    });

    return Buffer.from(await workbook.xlsx.writeBuffer());
  }

  /**
   * Generates a CSV formatted string for the inventory list.
   */
  static exportInventoryCSV(items: InventoryListItem[]): string {
    const headers = [
      "Product Name",
      "SKU",
      "Barcode",
      "Category",
      "Store",
      "On Hand",
      "Reserved",
      "Available",
      "Unit",
      "Stock Status",
      "Average Cost",
      "Inventory Value",
    ];

    const rows = items.map((i) => [
      `"${i.productName.replace(/"/g, '""')}"`,
      i.sku,
      i.primaryBarcode || "",
      `"${(i.categoryName || "").replace(/"/g, '""')}"`,
      `"${i.storeName.replace(/"/g, '""')}"`,
      i.quantity,
      i.reservedQuantity,
      i.availableQuantity,
      i.unitName,
      i.status,
      i.averageCost.toFixed(2),
      i.inventoryValue.toFixed(2),
    ]);

    return [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  }
}

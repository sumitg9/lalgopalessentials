import { PrintableLabelItem, LabelPrintConfig } from "@/types/barcode.types";

export class BarcodePrintService {
  /**
   * Default label size configurations in millimeters (mm).
   */
  static getDefaultConfig(size: "small" | "medium" | "large" | "custom"): LabelPrintConfig {
    switch (size) {
      case "small":
        return {
          size: "small",
          widthMm: 38,
          heightMm: 25,
          showProductName: true,
          showSKU: true,
          showPrice: true,
          showMRP: false,
          showStoreName: false,
          copiesPerItem: 1,
        };
      case "large":
        return {
          size: "large",
          widthMm: 75,
          heightMm: 50,
          showProductName: true,
          showSKU: true,
          showPrice: true,
          showMRP: true,
          showStoreName: true,
          copiesPerItem: 1,
        };
      case "medium":
      default:
        return {
          size: "medium",
          widthMm: 50,
          heightMm: 30,
          showProductName: true,
          showSKU: true,
          showPrice: true,
          showMRP: true,
          showStoreName: false,
          copiesPerItem: 1,
        };
    }
  }

  /**
   * Generates printable HTML sheet content for browser window.print().
   */
  static generatePrintableHtml(items: PrintableLabelItem[], config: LabelPrintConfig): string {
    const labelsHtml: string[] = [];

    items.forEach((item) => {
      const copies = item.copies || config.copiesPerItem || 1;
      for (let i = 0; i < copies; i++) {
        labelsHtml.push(`
          <div class="label-box" style="width: ${config.widthMm}mm; height: ${config.heightMm}mm;">
            ${config.showStoreName ? `<div class="store-name">${item.storeName}</div>` : ""}
            ${config.showProductName ? `<div class="product-name">${item.productName}</div>` : ""}
            ${config.showSKU ? `<div class="product-sku">SKU: ${item.sku}</div>` : ""}
            <div class="barcode-display">*${item.barcode}*</div>
            <div class="barcode-code">${item.barcode}</div>
            ${config.showPrice ? `<div class="product-price">₹${item.sellingPrice.toFixed(2)}${config.showMRP && item.mrp ? ` <span class="mrp">MRP: ₹${item.mrp.toFixed(2)}</span>` : ""}</div>` : ""}
          </div>
        `);
      }
    });

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Lalgopal Barcode Labels Print Sheet</title>
          <style>
            @page { margin: 0; size: auto; }
            body { font-family: monospace, sans-serif; margin: 0; padding: 10px; background: #fff; }
            .print-grid { display: flex; flex-wrap: wrap; gap: 8px; }
            .label-box {
              border: 1px dashed #ccc;
              box-sizing: border-box;
              padding: 4px;
              display: flex;
              flex-direction: column;
              justify-content: center;
              align-items: center;
              text-align: center;
              page-break-inside: avoid;
            }
            .store-name { font-size: 8px; font-weight: bold; text-transform: uppercase; color: #555; }
            .product-name { font-size: 10px; font-weight: bold; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 95%; }
            .product-sku { font-size: 8px; color: #666; }
            .barcode-display { font-family: 'Courier New', monospace; font-size: 18px; font-weight: bold; letter-spacing: 2px; margin: 2px 0; }
            .barcode-code { font-size: 9px; font-family: monospace; }
            .product-price { font-size: 11px; font-weight: bold; color: #000; margin-top: 2px; }
            .mrp { text-decoration: line-through; color: #777; font-size: 9px; font-weight: normal; margin-left: 4px; }
          </style>
        </head>
        <body>
          <div class="print-grid">
            ${labelsHtml.join("")}
          </div>
        </body>
      </html>
    `;
  }
}

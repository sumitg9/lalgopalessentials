import { formatCurrency } from "@/lib/utils";

export interface ReceiptData {
  storeName: string;
  storeAddress?: string;
  storePhone?: string;
  gstNumber?: string;
  enableGst?: boolean;
  orderNumber: string;
  createdAt: string;
  cashierName: string;
  customerName?: string;
  items: {
    name: string;
    sku: string;
    quantity: number;
    unitName: string;
    unitPrice: number;
    lineDiscount: number;
    lineTotal: number;
  }[];
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  cgst: number;
  sgst: number;
  roundOff: number;
  grandTotal: number;
  paidAmount: number;
  changeAmount: number;
  payments: { method: string; amount: number }[];
  footerMessage?: string;
}

export class ReceiptService {
  /**
   * Generates printable thermal receipt HTML for 58mm / 80mm printers.
   * Supports GST and Non-GST compliant bill formats based on store configuration.
   */
  static generateThermalReceiptHtml(data: ReceiptData, widthMm: 58 | 80 = 80): string {
    const isGstEnabled = data.enableGst !== false && Boolean(data.gstNumber || data.taxTotal > 0);

    const itemsHtml = data.items
      .map(
        (item) => `
        <tr>
          <td colspan="4" class="item-title">${item.name}</td>
        </tr>
        <tr class="item-row">
          <td class="col-sku">${item.sku}</td>
          <td class="col-qty">${item.quantity} ${item.unitName}</td>
          <td class="col-price">${formatCurrency(item.unitPrice)}</td>
          <td class="col-total">${formatCurrency(item.lineTotal)}</td>
        </tr>
      `
      )
      .join("");

    const paymentsHtml = data.payments
      .map(
        (p) => `
        <div class="row">
          <span>Paid via ${p.method}:</span>
          <span>${formatCurrency(p.amount)}</span>
        </div>
      `
      )
      .join("");

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Receipt ${data.orderNumber}</title>
          <style>
            @page { margin: 0; size: ${widthMm}mm auto; }
            body { font-family: 'Courier New', monospace; font-size: 11px; width: ${widthMm}mm; margin: 0 auto; padding: 8px; color: #000; background: #fff; }
            .header { text-align: center; margin-bottom: 8px; }
            .store-title { font-size: 14px; font-weight: bold; text-transform: uppercase; }
            .store-info { font-size: 9px; color: #333; margin-top: 2px; }
            .bill-type { font-size: 9px; font-weight: bold; text-transform: uppercase; margin-top: 3px; letter-spacing: 0.5px; }
            .divider { border-bottom: 1px dashed #000; margin: 6px 0; }
            .meta-info { font-size: 10px; margin-bottom: 6px; }
            table { width: 100%; border-collapse: collapse; margin: 4px 0; }
            .item-title { font-weight: bold; font-size: 10px; padding-top: 4px; }
            .item-row td { font-size: 9px; padding-bottom: 4px; }
            .col-sku { width: 35%; color: #444; }
            .col-qty { width: 25%; text-align: center; }
            .col-price { width: 20%; text-align: right; }
            .col-total { width: 20%; text-align: right; font-weight: bold; }
            .totals-table { width: 100%; font-size: 10px; margin-top: 4px; }
            .totals-table td { padding: 1px 0; }
            .grand-total { font-size: 13px; font-weight: bold; border-top: 1px dashed #000; border-bottom: 1px dashed #000; padding: 4px 0; }
            .row { display: flex; justify-content: space-between; font-size: 10px; margin: 2px 0; }
            .footer { text-align: center; font-size: 9px; margin-top: 10px; color: #333; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="store-title">${data.storeName}</div>
            ${data.storeAddress ? `<div class="store-info">${data.storeAddress}</div>` : ""}
            ${data.storePhone ? `<div class="store-info">Ph: ${data.storePhone}</div>` : ""}
            ${isGstEnabled && data.gstNumber ? `<div class="store-info">GSTIN: <strong>${data.gstNumber}</strong></div>` : ""}
            <div class="bill-type">${isGstEnabled ? "TAX INVOICE (GST)" : "RETAIL SALE BILL"}</div>
          </div>

          <div class="divider"></div>

          <div class="meta-info">
            <div>Receipt #: <strong>${data.orderNumber}</strong></div>
            <div>Date: ${new Date(data.createdAt).toLocaleString("en-IN")}</div>
            <div>Cashier: ${data.cashierName}</div>
            <div>Customer: ${data.customerName || "Walk-in Customer"}</div>
          </div>

          <div class="divider"></div>

          <table>
            <thead>
              <tr style="border-bottom: 1px solid #000; font-size: 9px; font-weight: bold;">
                <th style="text-align: left;">SKU</th>
                <th style="text-align: center;">Qty</th>
                <th style="text-align: right;">Rate</th>
                <th style="text-align: right;">Amt</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHtml}
            </tbody>
          </table>

          <div class="divider"></div>

          <div class="totals-table">
            <div class="row"><span>Subtotal:</span><span>${formatCurrency(data.subtotal)}</span></div>
            ${data.discountTotal > 0 ? `<div class="row"><span>Discount:</span><span>-${formatCurrency(data.discountTotal)}</span></div>` : ""}
            ${isGstEnabled && data.cgst > 0 ? `<div class="row"><span>CGST:</span><span>${formatCurrency(data.cgst)}</span></div>` : ""}
            ${isGstEnabled && data.sgst > 0 ? `<div class="row"><span>SGST:</span><span>${formatCurrency(data.sgst)}</span></div>` : ""}
            ${data.roundOff !== 0 ? `<div class="row"><span>Round Off:</span><span>${data.roundOff > 0 ? "+" : ""}${formatCurrency(data.roundOff)}</span></div>` : ""}
            <div class="row grand-total"><span>GRAND TOTAL:</span><span>${formatCurrency(data.grandTotal)}</span></div>
          </div>

          <div style="margin-top: 6px;">
            ${paymentsHtml}
            ${data.changeAmount > 0 ? `<div class="row" style="font-weight: bold;"><span>Change Given:</span><span>${formatCurrency(data.changeAmount)}</span></div>` : ""}
          </div>

          <div class="divider"></div>

          <div class="footer">
            <p style="font-weight: bold; margin: 2px 0;">${data.footerMessage || "THANK YOU FOR SHOPPING WITH US!"}</p>
            <p style="margin: 0;">Please visit again.</p>
          </div>
        </body>
      </html>
    `;
  }
}

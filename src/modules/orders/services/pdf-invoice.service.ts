import { OrderDetail } from "@/types/orders.types";
import { formatCurrency } from "@/lib/utils";

export class PDFInvoiceService {
  /**
   * Generates printable A4 Tax Invoice HTML document for an Order.
   */
  static generateA4InvoiceHtml(order: OrderDetail): string {
    const itemsHtml = order.items
      .map(
        (item, idx) => `
        <tr>
          <td style="text-align: center;">${idx + 1}</td>
          <td>
            <strong>${item.productNameSnapshot}</strong>
            <div style="font-size: 10px; color: #666;">SKU: ${item.skuSnapshot}</div>
          </td>
          <td style="text-align: center;">${item.quantity}</td>
          <td style="text-align: right;">${formatCurrency(item.unitPrice)}</td>
          <td style="text-align: right;">${formatCurrency(item.discount)}</td>
          <td style="text-align: center;">${item.taxRate}%</td>
          <td style="text-align: right; font-weight: bold;">${formatCurrency(item.total)}</td>
        </tr>
      `
      )
      .join("");

    const paymentsHtml = order.payments
      .map(
        (p) => `
        <tr>
          <td>${p.method}</td>
          <td style="text-align: right;">${formatCurrency(p.amount)}</td>
          <td>${p.transactionReference || "N/A"}</td>
          <td>${new Date(p.paidAt).toLocaleString("en-IN")}</td>
        </tr>
      `
      )
      .join("");

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Tax Invoice - ${order.orderNumber}</title>
          <style>
            @page { size: A4; margin: 15mm; }
            body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 12px; color: #111; background: #fff; margin: 0; padding: 0; }
            .header-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; border-bottom: 2px solid #10b981; padding-bottom: 10px; }
            .store-title { font-size: 22px; font-weight: bold; color: #047857; text-transform: uppercase; }
            .invoice-title { font-size: 20px; font-weight: bold; text-align: right; color: #333; }
            .info-grid { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            .info-grid td { width: 50%; vertical-align: top; font-size: 11px; line-height: 1.5; }
            .section-header { font-size: 12px; font-weight: bold; background: #f3f4f6; padding: 6px 10px; border-radius: 4px; margin-bottom: 8px; text-transform: uppercase; color: #374151; }
            table.items-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            table.items-table th { background: #047857; color: #fff; text-align: left; padding: 8px; font-size: 11px; }
            table.items-table td { padding: 8px; border-bottom: 1px solid #e5e7eb; font-size: 11px; }
            .totals-container { width: 40%; float: right; margin-bottom: 20px; }
            .totals-table { width: 100%; border-collapse: collapse; font-size: 11px; }
            .totals-table td { padding: 4px 0; }
            .grand-total-row { font-size: 14px; font-weight: bold; border-top: 2px solid #000; border-bottom: 2px solid #000; color: #047857; }
            .clear { clear: both; }
            .footer { margin-top: 30px; border-top: 1px solid #e5e7eb; pt-10px; text-align: center; font-size: 10px; color: #666; }
          </style>
        </head>
        <body>
          <table class="header-table">
            <tr>
              <td>
                <div class="store-title">${order.storeName || "Lalgopal Essentials"}</div>
                <div>${order.storeAddress || "South Deshbandhu Para, Siliguri"}</div>
                <div>Ph: ${order.storePhone || "9832017554"}${order.storeGst ? ` | GSTIN: ${order.storeGst}` : ""}</div>
              </td>
              <td class="invoice-title">
                TAX INVOICE
                <div style="font-size: 12px; font-weight: normal; color: #666; margin-top: 4px;">Invoice #: <strong>${order.orderNumber}</strong></div>
                <div style="font-size: 11px; font-weight: normal; color: #666;">Date: ${new Date(order.createdAt).toLocaleDateString("en-IN", { dateStyle: "long" })}</div>
              </td>
            </tr>
          </table>

          <table class="info-grid">
            <tr>
              <td>
                <div class="section-header">Customer Details</div>
                <div><strong>Name:</strong> ${order.customerName}</div>
                ${order.customerPhone ? `<div><strong>Phone:</strong> ${order.customerPhone}</div>` : ""}
                ${order.customerEmail ? `<div><strong>Email:</strong> ${order.customerEmail}</div>` : ""}
              </td>
              <td style="padding-left: 20px;">
                <div class="section-header">Order & Source Details</div>
                <div><strong>Order Source:</strong> ${order.source} (${order.channel})</div>
                <div><strong>Cashier:</strong> ${order.cashierName}</div>
                <div><strong>Order Status:</strong> ${order.status}</div>
                <div><strong>Payment Status:</strong> ${order.paymentStatus}</div>
              </td>
            </tr>
          </table>

          <table class="items-table">
            <thead>
              <tr>
                <th style="width: 5%; text-align: center;">#</th>
                <th style="width: 40%;">Item Description</th>
                <th style="width: 10%; text-align: center;">Qty</th>
                <th style="width: 12%; text-align: right;">Unit Price</th>
                <th style="width: 10%; text-align: right;">Discount</th>
                <th style="width: 8%; text-align: center;">Tax %</th>
                <th style="width: 15%; text-align: right;">Amount</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHtml}
            </tbody>
          </table>

          <div class="totals-container">
            <table class="totals-table">
              <tr><td>Subtotal:</td><td style="text-align: right;">${formatCurrency(order.subtotal)}</td></tr>
              ${order.discount > 0 ? `<tr><td>Discount:</td><td style="text-align: right; color: #047857;">-${formatCurrency(order.discount)}</td></tr>` : ""}
              <tr><td>GST Tax Total:</td><td style="text-align: right;">${formatCurrency(order.tax)}</td></tr>
              <tr><td>CGST (50%):</td><td style="text-align: right;">${formatCurrency(order.tax / 2)}</td></tr>
              <tr><td>SGST (50%):</td><td style="text-align: right;">${formatCurrency(order.tax / 2)}</td></tr>
              ${order.roundOff !== 0 ? `<tr><td>Round Off:</td><td style="text-align: right;">${order.roundOff > 0 ? "+" : ""}${formatCurrency(order.roundOff)}</td></tr>` : ""}
              <tr class="grand-total-row"><td>GRAND TOTAL:</td><td style="text-align: right;">${formatCurrency(order.total)}</td></tr>
            </table>
          </div>

          <div class="clear"></div>

          <div style="margin-top: 20px;">
            <div class="section-header">Payment History</div>
            <table class="items-table" style="margin-bottom: 10px;">
              <thead>
                <tr>
                  <th>Method</th>
                  <th style="text-align: right;">Amount</th>
                  <th>Reference ID</th>
                  <th>Date & Time</th>
                </tr>
              </thead>
              <tbody>
                ${paymentsHtml}
              </tbody>
            </table>
          </div>

          <div class="footer">
            <p><strong>Thank you for your business!</strong> | Computer generated tax invoice under GST Rules.</p>
          </div>
        </body>
      </html>
    `;
  }
}

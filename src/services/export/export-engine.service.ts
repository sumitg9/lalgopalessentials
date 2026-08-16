import ExcelJS from "exceljs";

export interface ReportColumnDef {
  header: string;
  key: string;
  width?: number;
  align?: "left" | "center" | "right";
  isCurrency?: boolean;
  isInteger?: boolean;
  isPercentage?: boolean;
}

export interface ReportSection {
  title: string;
  description?: string;
  columns: ReportColumnDef[];
  rows: Record<string, any>[];
  totalsRow?: Record<string, any>;
}

export interface ReportSummaryMetric {
  label: string;
  value: string | number;
  subtext?: string;
}

export interface StoreMetadata {
  name: string;
  address?: string | null;
  phone?: string | null;
  gstNumber?: string | null;
}

export interface ReportExportData {
  title: string;
  subtitle?: string;
  store: StoreMetadata;
  generatedAt?: Date;
  generatedByName?: string;
  filtersApplied?: Record<string, string>;
  summaryMetrics?: ReportSummaryMetric[];
  sections: ReportSection[];
}

export class ExportEngineService {
  /**
   * Generates a professionally styled Excel (.xlsx) workbook buffer using ExcelJS.
   */
  static async generateExcel(data: ReportExportData): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Lalgopal Essentials POS & ERP";
    workbook.created = data.generatedAt || new Date();

    const sheet = workbook.addWorksheet(data.title.slice(0, 30));

    // 1. Store Header Banner
    const storeTitleRow = sheet.addRow([data.store.name.toUpperCase()]);
    storeTitleRow.font = { name: "Calibri", size: 16, bold: true, color: { argb: "FF047857" } };
    sheet.mergeCells(`A1:F1`);

    let currentRowIdx = 2;
    const storeInfoParts = [
      data.store.address,
      data.store.phone ? `Ph: ${data.store.phone}` : null,
      data.store.gstNumber ? `GSTIN: ${data.store.gstNumber}` : null,
    ].filter(Boolean);

    if (storeInfoParts.length > 0) {
      const storeInfoRow = sheet.addRow([storeInfoParts.join(" | ")]);
      storeInfoRow.font = { name: "Calibri", size: 9, color: { argb: "FF4B5563" } };
      sheet.mergeCells(`A${currentRowIdx}:F${currentRowIdx}`);
      currentRowIdx++;
    }

    // Report Title & Subtitle
    const reportTitleRow = sheet.addRow([data.title]);
    reportTitleRow.font = { name: "Calibri", size: 13, bold: true, color: { argb: "FF111827" } };
    sheet.mergeCells(`A${currentRowIdx}:F${currentRowIdx}`);
    currentRowIdx++;

    const genDateStr = (data.generatedAt || new Date()).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
    const metaRow = sheet.addRow([`Generated on: ${genDateStr} | Cashier/User: ${data.generatedByName || "Authorized Staff"}`]);
    metaRow.font = { name: "Calibri", size: 9, italic: true, color: { argb: "FF6B7280" } };
    sheet.mergeCells(`A${currentRowIdx}:F${currentRowIdx}`);
    currentRowIdx++;

    // Filters Summary
    if (data.filtersApplied && Object.keys(data.filtersApplied).length > 0) {
      const filterStr = Object.entries(data.filtersApplied)
        .map(([k, v]) => `${k}: ${v}`)
        .join(" | ");
      const filterRow = sheet.addRow([`Filters: ${filterStr}`]);
      filterRow.font = { name: "Calibri", size: 9, bold: true, color: { argb: "FF065F46" } };
      sheet.mergeCells(`A${currentRowIdx}:F${currentRowIdx}`);
      currentRowIdx++;
    }

    sheet.addRow([]); // Blank line
    currentRowIdx++;

    // 2. Summary Metric Cards (if any)
    if (data.summaryMetrics && data.summaryMetrics.length > 0) {
      const metricHeaderRow = sheet.addRow(["EXECUTIVE SUMMARY METRICS"]);
      metricHeaderRow.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF047857" } };
      currentRowIdx++;

      for (const m of data.summaryMetrics) {
        const row = sheet.addRow([m.label, m.value, m.subtext || ""]);
        row.getCell(1).font = { bold: true, size: 10 };
        row.getCell(2).font = { bold: true, color: { argb: "FF047857" }, size: 10 };
        row.getCell(3).font = { italic: true, size: 9, color: { argb: "FF6B7280" } };
        currentRowIdx++;
      }

      sheet.addRow([]); // Blank line
      currentRowIdx++;
    }

    // 3. Render Each Data Section
    for (const section of data.sections) {
      // Section Heading
      const secHeadingRow = sheet.addRow([section.title.toUpperCase()]);
      secHeadingRow.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FF065F46" } };
      currentRowIdx++;

      if (section.description) {
        const descRow = sheet.addRow([section.description]);
        descRow.font = { name: "Calibri", size: 9, italic: true, color: { argb: "FF6B7280" } };
        currentRowIdx++;
      }

      // Column Headers
      const colHeaders = section.columns.map((c) => c.header);
      const headerRow = sheet.addRow(colHeaders);
      headerRow.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
      headerRow.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF047857" }, // Emerald theme header
      };
      headerRow.alignment = { vertical: "middle" };
      currentRowIdx++;

      // Data Rows
      section.rows.forEach((r, rowIdx) => {
        const rowValues = section.columns.map((col) => {
          const val = r[col.key];
          return val !== undefined && val !== null ? val : "—";
        });

        const dataRow = sheet.addRow(rowValues);
        dataRow.font = { name: "Calibri", size: 10 };

        // Alternating zebra striping
        if (rowIdx % 2 === 1) {
          dataRow.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FFF9FAFB" },
          };
        }

        // Apply alignment & cell borders
        section.columns.forEach((col, colIdx) => {
          const cell = dataRow.getCell(colIdx + 1);
          cell.alignment = {
            horizontal: col.align || (col.isCurrency || col.isInteger || col.isPercentage ? "right" : "left"),
            vertical: "middle",
          };
          cell.border = {
            bottom: { style: "thin", color: { argb: "FFE5E7EB" } },
          };
        });

        currentRowIdx++;
      });

      // Totals Row (if provided)
      if (section.totalsRow) {
        const totalsValues = section.columns.map((col) => {
          const val = section.totalsRow![col.key];
          return val !== undefined && val !== null ? val : "";
        });

        const totalsRow = sheet.addRow(totalsValues);
        totalsRow.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF111827" } };
        totalsRow.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFECFDF5" }, // Light emerald
        };

        section.columns.forEach((col, colIdx) => {
          const cell = totalsRow.getCell(colIdx + 1);
          cell.alignment = {
            horizontal: col.align || (col.isCurrency || col.isInteger || col.isPercentage ? "right" : "left"),
            vertical: "middle",
          };
          cell.border = {
            top: { style: "thin", color: { argb: "FF047857" } },
            bottom: { style: "double", color: { argb: "FF047857" } },
          };
        });

        currentRowIdx++;
      }

      sheet.addRow([]); // Blank spacing line
      currentRowIdx++;
    }

    // Set column widths based on section columns definition
    const maxCols = Math.max(...data.sections.map((s) => s.columns.length), 6);
    for (let i = 1; i <= maxCols; i++) {
      const col = sheet.getColumn(i);
      const definedWidth = data.sections[0]?.columns[i - 1]?.width;
      col.width = definedWidth || 18;
    }

    return Buffer.from(await workbook.xlsx.writeBuffer());
  }

  /**
   * Generates standard RFC 4180 compliant CSV formatted string.
   */
  static generateCSV(data: ReportExportData): string {
    const lines: string[] = [];

    // Header comment lines
    lines.push(`"${data.store.name} - ${data.title}"`);
    if (data.store.address || data.store.phone || data.store.gstNumber) {
      lines.push(`"${[data.store.address, data.store.phone, data.store.gstNumber].filter(Boolean).join(" | ")}"`);
    }
    lines.push(`"Generated: ${(data.generatedAt || new Date()).toISOString()}"`);

    if (data.filtersApplied) {
      const filterStr = Object.entries(data.filtersApplied)
        .map(([k, v]) => `${k}: ${v}`)
        .join(" | ");
      lines.push(`"Filters: ${filterStr}"`);
    }
    lines.push("");

    // Summary Metrics
    if (data.summaryMetrics && data.summaryMetrics.length > 0) {
      lines.push('"EXECUTIVE SUMMARY"');
      lines.push('"Metric","Value","Notes"');
      for (const m of data.summaryMetrics) {
        lines.push(`"${m.label}","${m.value}","${m.subtext || ""}"`);
      }
      lines.push("");
    }

    // Sections
    for (const section of data.sections) {
      lines.push(`"SECTION: ${section.title}"`);
      if (section.description) lines.push(`"${section.description}"`);

      // Column headers
      lines.push(section.columns.map((c) => `"${c.header.replace(/"/g, '""')}"`).join(","));

      // Data Rows
      for (const row of section.rows) {
        const rowVals = section.columns.map((col) => {
          const val = row[col.key];
          if (val === undefined || val === null) return '""';
          if (typeof val === "number") return val.toString();
          return `"${String(val).replace(/"/g, '""')}"`;
        });
        lines.push(rowVals.join(","));
      }

      // Totals row
      if (section.totalsRow) {
        const totalsVals = section.columns.map((col) => {
          const val = section.totalsRow![col.key];
          if (val === undefined || val === null) return '""';
          if (typeof val === "number") return val.toString();
          return `"${String(val).replace(/"/g, '""')}"`;
        });
        lines.push(totalsVals.join(","));
      }

      lines.push("");
    }

    return lines.join("\n");
  }

  /**
   * Generates clean, responsive, print-optimized A4 HTML suitable for thermal/laser printers and browser PDF export.
   */
  static generatePrintableHtml(data: ReportExportData): string {
    const genDateStr = (data.generatedAt || new Date()).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });

    const summaryCardsHtml =
      data.summaryMetrics && data.summaryMetrics.length > 0
        ? `
        <div class="summary-grid">
          ${data.summaryMetrics
            .map(
              (m) => `
            <div class="summary-card">
              <div class="summary-label">${m.label}</div>
              <div class="summary-value">${m.value}</div>
              ${m.subtext ? `<div class="summary-subtext">${m.subtext}</div>` : ""}
            </div>
          `
            )
            .join("")}
        </div>
      `
        : "";

    const sectionsHtml = data.sections
      .map((section) => {
        const headersHtml = section.columns
          .map((c) => `<th style="text-align: ${c.align || (c.isCurrency || c.isInteger || c.isPercentage ? "right" : "left")};">${c.header}</th>`)
          .join("");

        const rowsHtml = section.rows
          .map(
            (r) => `
          <tr>
            ${section.columns
              .map((c) => {
                const val = r[c.key];
                const displayVal = val !== undefined && val !== null ? val : "—";
                const align = c.align || (c.isCurrency || c.isInteger || c.isPercentage ? "right" : "left");
                const isMono = c.isCurrency || c.isInteger || c.isPercentage;
                return `<td style="text-align: ${align};" class="${isMono ? "font-mono" : ""}">${displayVal}</td>`;
              })
              .join("")}
          </tr>
        `
          )
          .join("");

        const totalsHtml = section.totalsRow
          ? `
          <tr class="totals-row">
            ${section.columns
              .map((c) => {
                const val = section.totalsRow![c.key];
                const displayVal = val !== undefined && val !== null ? val : "";
                const align = c.align || (c.isCurrency || c.isInteger || c.isPercentage ? "right" : "left");
                return `<td style="text-align: ${align}; font-weight: bold;">${displayVal}</td>`;
              })
              .join("")}
          </tr>
        `
          : "";

        return `
          <div class="section-block">
            <div class="section-title">${section.title}</div>
            ${section.description ? `<div class="section-desc">${section.description}</div>` : ""}
            <table class="report-table">
              <thead>
                <tr>${headersHtml}</tr>
              </thead>
              <tbody>
                ${rowsHtml}
                ${totalsHtml}
              </tbody>
            </table>
          </div>
        `;
      })
      .join("");

    const filterTagsHtml =
      data.filtersApplied && Object.keys(data.filtersApplied).length > 0
        ? `
        <div class="filters-container">
          <strong>Applied Filters:</strong>
          ${Object.entries(data.filtersApplied)
            .map(([k, v]) => `<span class="filter-pill">${k}: ${v}</span>`)
            .join(" ")}
        </div>
      `
        : "";

    return `
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="UTF-8">
          <title>${data.title} - ${data.store.name}</title>
          <style>
            @page {
              size: A4 portrait;
              margin: 12mm 15mm;
            }
            @media print {
              body { font-size: 11px; }
              .no-print { display: none !important; }
              .page-break { page-break-before: always; }
              tr { page-break-inside: avoid; }
            }
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
              color: #1f2937;
              background: #ffffff;
              margin: 0;
              padding: 15px;
              font-size: 12px;
              line-height: 1.4;
            }
            .header-bar {
              border-bottom: 2.5px solid #047857;
              padding-bottom: 12px;
              margin-bottom: 16px;
              display: flex;
              justify-content: space-between;
              align-items: flex-start;
            }
            .store-name {
              font-size: 20px;
              font-weight: 800;
              color: #047857;
              letter-spacing: -0.5px;
              text-transform: uppercase;
            }
            .store-meta {
              font-size: 10px;
              color: #6b7280;
              margin-top: 2px;
            }
            .report-title-box {
              text-align: right;
            }
            .report-title {
              font-size: 16px;
              font-weight: 700;
              color: #111827;
            }
            .report-meta {
              font-size: 10px;
              color: #6b7280;
              margin-top: 2px;
            }
            .filters-container {
              background: #f0fdf4;
              border: 1px solid #bbf7d0;
              border-radius: 6px;
              padding: 6px 10px;
              font-size: 10px;
              color: #166534;
              margin-bottom: 16px;
            }
            .filter-pill {
              display: inline-block;
              background: #dcfce7;
              padding: 2px 6px;
              border-radius: 4px;
              font-weight: 600;
              margin-left: 4px;
            }
            .summary-grid {
              display: grid;
              grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
              gap: 10px;
              margin-bottom: 18px;
            }
            .summary-card {
              background: #f9fafb;
              border: 1px solid #e5e7eb;
              border-left: 3px solid #047857;
              border-radius: 6px;
              padding: 8px 10px;
            }
            .summary-label {
              font-size: 9px;
              text-transform: uppercase;
              font-weight: 700;
              color: #6b7280;
            }
            .summary-value {
              font-size: 15px;
              font-weight: 800;
              font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
              color: #111827;
              margin-top: 2px;
            }
            .summary-subtext {
              font-size: 9px;
              color: #9ca3af;
              margin-top: 1px;
            }
            .section-block {
              margin-bottom: 22px;
            }
            .section-title {
              font-size: 12px;
              font-weight: 700;
              color: #065f46;
              text-transform: uppercase;
              letter-spacing: 0.5px;
              margin-bottom: 6px;
            }
            .section-desc {
              font-size: 10px;
              color: #6b7280;
              margin-bottom: 6px;
            }
            table.report-table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 8px;
            }
            table.report-table th {
              background: #047857;
              color: #ffffff;
              font-size: 10px;
              font-weight: 700;
              padding: 6px 8px;
              text-transform: uppercase;
            }
            table.report-table td {
              padding: 6px 8px;
              border-bottom: 1px solid #e5e7eb;
              font-size: 10.5px;
            }
            table.report-table tbody tr:nth-child(even) {
              background: #f9fafb;
            }
            tr.totals-row td {
              background: #ecfdf5 !important;
              border-top: 1.5px solid #047857;
              border-bottom: 2px solid #047857;
              color: #065f46;
            }
            .font-mono {
              font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
            }
            .footer-sign {
              margin-top: 30px;
              padding-top: 12px;
              border-top: 1px dashed #d1d5db;
              display: flex;
              justify-content: space-between;
              font-size: 10px;
              color: #6b7280;
            }
            .print-btn-bar {
              position: fixed;
              bottom: 20px;
              right: 20px;
              background: #047857;
              color: white;
              padding: 10px 18px;
              border-radius: 8px;
              font-weight: bold;
              cursor: pointer;
              box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            }
          </style>
        </head>
        <body>
          <div class="header-bar">
            <div>
              <div class="store-name">${data.store.name}</div>
              <div class="store-meta">
                ${[data.store.address, data.store.phone ? `Ph: ${data.store.phone}` : null, data.store.gstNumber ? `GSTIN: ${data.store.gstNumber}` : null]
                  .filter(Boolean)
                  .join(" • ")}
              </div>
            </div>
            <div class="report-title-box">
              <div class="report-title">${data.title}</div>
              <div class="report-meta">Generated: ${genDateStr}</div>
              ${data.generatedByName ? `<div class="report-meta">Prepared by: ${data.generatedByName}</div>` : ""}
            </div>
          </div>

          ${filterTagsHtml}
          ${summaryCardsHtml}
          ${sectionsHtml}

          <div class="footer-sign">
            <div>Lalgopal Essentials POS & ERP Audit System</div>
            <div>Authorized Signature: _______________________</div>
          </div>

          <div class="no-print print-btn-bar" onclick="window.print()">
            🖨️ Click to Print / Save as PDF
          </div>
        </body>
      </html>
    `;
  }
}

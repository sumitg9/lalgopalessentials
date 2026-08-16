"use server";

import { ReportExportAdapterService } from "../services/report-export-adapter.service";
import { ExportEngineService, ReportExportData } from "@/services/export/export-engine.service";

export type ReportType = "sales_summary" | "inventory_valuation" | "sales_transactions";
export type ExportFormat = "xlsx" | "csv" | "html";

export interface ExportReportParams {
  reportType: ReportType;
  format: ExportFormat;
  storeId: string;
  startDate?: string;
  endDate?: string;
  userName?: string;
}

export async function getReportExportData(
  reportType: ReportType,
  storeId: string,
  startDateStr?: string,
  endDateStr?: string,
  userName?: string
): Promise<ReportExportData> {
  const start = startDateStr ? new Date(startDateStr) : undefined;
  const end = endDateStr ? new Date(endDateStr) : undefined;

  switch (reportType) {
    case "sales_summary":
      return await ReportExportAdapterService.getSalesSummaryExportData(storeId, start, end, userName);
    case "inventory_valuation":
      return await ReportExportAdapterService.getInventoryValuationExportData(storeId, userName);
    case "sales_transactions":
      return await ReportExportAdapterService.getSalesTransactionsRegisterExportData(storeId, start, end, userName);
    default:
      return await ReportExportAdapterService.getSalesSummaryExportData(storeId, start, end, userName);
  }
}

/**
 * Server Action: Generates CSV string or Print HTML for client consumption.
 */
export async function generateExportTextAction(
  reportType: ReportType,
  format: "csv" | "html",
  storeId: string,
  startDateStr?: string,
  endDateStr?: string,
  userName?: string
): Promise<string> {
  const data = await getReportExportData(reportType, storeId, startDateStr, endDateStr, userName);

  if (format === "csv") {
    return ExportEngineService.generateCSV(data);
  } else {
    return ExportEngineService.generatePrintableHtml(data);
  }
}

/**
 * Server Action: Generates Base64 encoded Excel workbook for direct browser download.
 */
export async function generateExportExcelBase64Action(
  reportType: ReportType,
  storeId: string,
  startDateStr?: string,
  endDateStr?: string,
  userName?: string
): Promise<{ filename: string; base64: string }> {
  const data = await getReportExportData(reportType, storeId, startDateStr, endDateStr, userName);
  const buffer = await ExportEngineService.generateExcel(data);

  const dateSlug = new Date().toISOString().slice(0, 10);
  const filename = `${reportType}_report_${dateSlug}.xlsx`;

  return {
    filename,
    base64: buffer.toString("base64"),
  };
}

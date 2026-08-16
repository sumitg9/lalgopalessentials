"use server";

import { ReportService } from "../services/report.service";

export async function getSalesReportAction(storeId: string, startDate?: string, endDate?: string) {
  return await ReportService.getSalesReport(
    storeId,
    startDate ? new Date(startDate) : undefined,
    endDate ? new Date(endDate) : undefined
  );
}

export async function getPaymentModeReportAction(storeId: string) {
  return await ReportService.getPaymentModeReport(storeId);
}

export async function getCategoryReportAction(storeId: string) {
  return await ReportService.getCategoryReport(storeId);
}

export async function getTaxReportAction(storeId: string) {
  return await ReportService.getTaxReport(storeId);
}

export async function getInventoryValuationReportAction(storeId: string) {
  return await ReportService.getInventoryValuationReport(storeId);
}

export async function getProductProfitReportAction(storeId: string, startDate?: string, endDate?: string) {
  return await ReportService.getProductProfitReport(
    storeId,
    startDate ? new Date(startDate) : undefined,
    endDate ? new Date(endDate) : undefined
  );
}

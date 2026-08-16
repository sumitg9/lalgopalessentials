import { NextRequest, NextResponse } from "next/server";
import { ReportType, ExportFormat, getReportExportData } from "@/modules/reports/actions/export.actions";
import { ExportEngineService } from "@/services/export/export-engine.service";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const reportType = (searchParams.get("reportType") || "sales_summary") as ReportType;
    const format = (searchParams.get("format") || "xlsx") as ExportFormat;
    const storeId = searchParams.get("storeId") || "store_delhi_01";
    const startDate = searchParams.get("startDate") || undefined;
    const endDate = searchParams.get("endDate") || undefined;
    const userName = searchParams.get("userName") || "System User";

    const exportData = await getReportExportData(reportType, storeId, startDate, endDate, userName);
    const dateSlug = new Date().toISOString().slice(0, 10);

    if (format === "xlsx") {
      const buffer = await ExportEngineService.generateExcel(exportData);
      const filename = `${reportType}_report_${dateSlug}.xlsx`;

      return new NextResponse(new Uint8Array(buffer), {
        status: 200,
        headers: {
          "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="${filename}"`,
        },
      });
    }

    if (format === "csv") {
      const csvStr = ExportEngineService.generateCSV(exportData);
      const filename = `${reportType}_report_${dateSlug}.csv`;

      return new NextResponse(csvStr, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filename}"`,
        },
      });
    }

    if (format === "html") {
      const htmlStr = ExportEngineService.generatePrintableHtml(exportData);

      return new NextResponse(htmlStr, {
        status: 200,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
        },
      });
    }

    return NextResponse.json({ error: "Unsupported format. Use xlsx, csv, or html." }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to generate report export" }, { status: 500 });
  }
}

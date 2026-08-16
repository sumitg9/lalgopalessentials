"use client";

import * as React from "react";
import {
  FileSpreadsheet,
  FileText,
  Printer,
  Download,
  Loader2,
  Calendar,
  Layers,
  Receipt,
  TrendingUp,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ReportType,
  ExportFormat,
  generateExportExcelBase64Action,
  generateExportTextAction,
} from "../actions/export.actions";

interface ReportExportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storeId?: string;
}

export function ReportExportModal({
  open,
  onOpenChange,
  storeId = "store_delhi_01",
}: ReportExportModalProps) {
  const [reportType, setReportType] = React.useState<ReportType>("sales_summary");
  const [format, setFormat] = React.useState<ExportFormat>("xlsx");
  const [dateRange, setDateRange] = React.useState<"all" | "today" | "this_month" | "custom">("all");
  const [startDate, setStartDate] = React.useState("");
  const [endDate, setEndDate] = React.useState("");
  const [isExporting, setIsExporting] = React.useState(false);

  const handleQuickDateChange = (val: "all" | "today" | "this_month" | "custom") => {
    setDateRange(val);
    const now = new Date();
    if (val === "today") {
      const todayStr = now.toISOString().slice(0, 10);
      setStartDate(todayStr);
      setEndDate(todayStr);
    } else if (val === "this_month") {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
      const todayStr = now.toISOString().slice(0, 10);
      setStartDate(firstDay);
      setEndDate(todayStr);
    } else if (val === "all") {
      setStartDate("");
      setEndDate("");
    }
  };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      if (format === "html") {
        // Open printable preview in new tab
        const html = await generateExportTextAction(
          reportType,
          "html",
          storeId,
          startDate || undefined,
          endDate || undefined
        );
        const win = window.open("", "_blank");
        if (win) {
          win.document.write(html);
          win.document.close();
        }
      } else if (format === "csv") {
        const csvStr = await generateExportTextAction(
          reportType,
          "csv",
          storeId,
          startDate || undefined,
          endDate || undefined
        );
        const blob = new Blob([csvStr], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${reportType}_report_${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
        URL.revokeObjectURL(url);
      } else if (format === "xlsx") {
        const res = await generateExportExcelBase64Action(
          reportType,
          storeId,
          startDate || undefined,
          endDate || undefined
        );
        const byteCharacters = atob(res.base64);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = res.filename;
        link.click();
        URL.revokeObjectURL(url);
      }

      onOpenChange(false);
    } catch (err: any) {
      alert(err.message || "Failed to generate report export");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2 text-foreground">
            <Download className="h-5 w-5 text-emerald-600" />
            <span>Export Store Reports & Ledgers</span>
          </DialogTitle>
          <DialogDescription className="text-xs">
            Generate executive Excel spreadsheets, CSV data, or print-ready PDF reports.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 text-xs py-2">
          {/* Report Type Selector */}
          <div className="space-y-1.5">
            <label className="font-bold text-foreground">1. Select Report Category</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setReportType("sales_summary")}
                className={`p-3 rounded-xl border text-left transition-all ${
                  reportType === "sales_summary"
                    ? "border-emerald-600 bg-emerald-50/60 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-100 ring-1 ring-emerald-600"
                    : "border-muted bg-card hover:bg-muted/40 text-muted-foreground"
                }`}
              >
                <div className="font-bold flex items-center gap-1.5 text-xs text-foreground mb-1">
                  <TrendingUp className="h-3.5 w-3.5 text-emerald-600" /> Sales & Tax
                </div>
                <div className="text-[10px] text-muted-foreground line-clamp-2">
                  Revenue, GST liability, payment splits, categories.
                </div>
              </button>

              <button
                type="button"
                onClick={() => setReportType("inventory_valuation")}
                className={`p-3 rounded-xl border text-left transition-all ${
                  reportType === "inventory_valuation"
                    ? "border-emerald-600 bg-emerald-50/60 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-100 ring-1 ring-emerald-600"
                    : "border-muted bg-card hover:bg-muted/40 text-muted-foreground"
                }`}
              >
                <div className="font-bold flex items-center gap-1.5 text-xs text-foreground mb-1">
                  <Layers className="h-3.5 w-3.5 text-purple-600" /> Stock Ledger
                </div>
                <div className="text-[10px] text-muted-foreground line-clamp-2">
                  Itemized quantities, cost valuations, retail value.
                </div>
              </button>

              <button
                type="button"
                onClick={() => setReportType("sales_transactions")}
                className={`p-3 rounded-xl border text-left transition-all ${
                  reportType === "sales_transactions"
                    ? "border-emerald-600 bg-emerald-50/60 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-100 ring-1 ring-emerald-600"
                    : "border-muted bg-card hover:bg-muted/40 text-muted-foreground"
                }`}
              >
                <div className="font-bold flex items-center gap-1.5 text-xs text-foreground mb-1">
                  <Receipt className="h-3.5 w-3.5 text-blue-600" /> Receipts Register
                </div>
                <div className="text-[10px] text-muted-foreground line-clamp-2">
                  Chronological POS transactions & payment modes.
                </div>
              </button>
            </div>
          </div>

          {/* Date Range Options */}
          {reportType !== "inventory_valuation" && (
            <div className="space-y-1.5">
              <label className="font-bold text-foreground flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-emerald-600" /> 2. Report Timeframe
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: "all", label: "All Time" },
                  { id: "today", label: "Today" },
                  { id: "this_month", label: "This Month" },
                  { id: "custom", label: "Custom Dates" },
                ].map((t) => (
                  <Button
                    key={t.id}
                    type="button"
                    variant={dateRange === t.id ? "default" : "outline"}
                    size="sm"
                    onClick={() => handleQuickDateChange(t.id as any)}
                    className="h-7 text-xs font-semibold px-2.5"
                  >
                    {t.label}
                  </Button>
                ))}
              </div>

              {dateRange === "custom" && (
                <div className="grid grid-cols-2 gap-2 pt-1.5">
                  <div>
                    <label className="text-[10px] text-muted-foreground">Start Date</label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full h-8 text-xs rounded-lg border bg-background px-2 mt-0.5"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-muted-foreground">End Date</label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full h-8 text-xs rounded-lg border bg-background px-2 mt-0.5"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Export Format Selector */}
          <div className="space-y-1.5">
            <label className="font-bold text-foreground">3. Export File Format</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setFormat("xlsx")}
                className={`p-2.5 rounded-xl border flex items-center gap-2 transition-all ${
                  format === "xlsx"
                    ? "border-emerald-600 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-600"
                    : "border-muted bg-card hover:bg-muted/40 text-muted-foreground"
                }`}
              >
                <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                <div className="text-left">
                  <div className="font-bold text-xs">Excel (.xlsx)</div>
                  <div className="text-[9px] text-muted-foreground">Styled workbook</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setFormat("csv")}
                className={`p-2.5 rounded-xl border flex items-center gap-2 transition-all ${
                  format === "csv"
                    ? "border-emerald-600 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-600"
                    : "border-muted bg-card hover:bg-muted/40 text-muted-foreground"
                }`}
              >
                <FileText className="h-4 w-4 text-blue-600" />
                <div className="text-left">
                  <div className="font-bold text-xs">CSV (.csv)</div>
                  <div className="text-[9px] text-muted-foreground">Standard data</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setFormat("html")}
                className={`p-2.5 rounded-xl border flex items-center gap-2 transition-all ${
                  format === "html"
                    ? "border-emerald-600 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-600"
                    : "border-muted bg-card hover:bg-muted/40 text-muted-foreground"
                }`}
              >
                <Printer className="h-4 w-4 text-purple-600" />
                <div className="text-left">
                  <div className="font-bold text-xs">Print / PDF</div>
                  <div className="text-[9px] text-muted-foreground">A4 layout</div>
                </div>
              </button>
            </div>
          </div>
        </div>

        <DialogFooter className="pt-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="default"
            disabled={isExporting}
            onClick={handleExport}
            className="gap-1.5 font-bold text-xs"
          >
            {isExporting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Generating Export...
              </>
            ) : (
              <>
                <Download className="h-3.5 w-3.5" /> Download / Generate
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

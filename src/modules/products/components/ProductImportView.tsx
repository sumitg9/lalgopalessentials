"use client";

import * as React from "react";
import Link from "next/link";
import { Download, Upload, FileSpreadsheet, CheckCircle2, AlertTriangle, ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ProductImportService, ImportRowData, ImportRowError } from "../services/product-import.service";

export function ProductImportView() {
  const [importRows, setImportRows] = React.useState<ImportRowData[]>([]);
  const [validationResult, setValidationResult] = React.useState<{
    validCount: number;
    errorCount: number;
    errors: ImportRowError[];
  } | null>(null);

  const handleDownloadTemplate = () => {
    const csvContent = ProductImportService.generateTemplateCSV();
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "lalgopal_products_import_template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (!text) return;

      const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
      if (lines.length < 2) return;

      const parsedRows: ImportRowData[] = [];
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(",").map((c) => c.replace(/^"|"$/g, "").trim());
        if (cols.length >= 2) {
          parsedRows.push({
            rowNumber: i + 1,
            name: cols[0] || "",
            sku: cols[1] || "",
            barcode: cols[2] || "",
            category: cols[3] || "",
            brand: cols[4] || "",
            unit: cols[5] || "",
            purchasePrice: parseFloat(cols[6]) || 0,
            sellingPrice: parseFloat(cols[7]) || 0,
            mrp: parseFloat(cols[8]) || 0,
            taxRate: parseFloat(cols[9]) || 5,
          });
        }
      }

      setImportRows(parsedRows);
      const res = ProductImportService.validateImportRows(parsedRows);
      setValidationResult(res);
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      <PageHeader
        title="Bulk Product SKU Import Workspace"
        description="Validate and import bulk product catalog records from CSV / Excel spreadsheets"
      >
        <Button variant="outline" size="sm" onClick={handleDownloadTemplate} className="gap-1.5 text-xs font-semibold">
          <Download className="h-4 w-4 text-emerald-600" /> Download Import Template
        </Button>
      </PageHeader>

      {/* File Selector Card */}
      <Card className="border-dashed border-2 p-6 text-center">
        <CardContent className="space-y-4 pt-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 border border-emerald-500/30">
            <FileSpreadsheet className="h-7 w-7" />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">Select Product CSV / Excel File</h3>
            <p className="text-xs text-muted-foreground mt-1">
              Select your prepared spreadsheet containing Product Name, SKU, Barcode, Prices, and Category mappings
            </p>
          </div>

          <div className="flex justify-center pt-2">
            <label className="cursor-pointer">
              <span className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow hover:bg-emerald-700 transition-colors">
                <Upload className="h-4 w-4" /> Browse CSV File
              </span>
              <input type="file" accept=".csv,.xlsx" onChange={handleFileChange} className="hidden" />
            </label>
          </div>
        </CardContent>
      </Card>

      {/* Validation Summary Panel */}
      {validationResult && (
        <Card className="space-y-4">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle className="text-base font-bold">Import File Validation Summary</CardTitle>
              <CardDescription className="text-xs">Parsed {importRows.length} catalog rows</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="success" className="gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" /> {validationResult.validCount} Valid
              </Badge>
              {validationResult.errorCount > 0 && (
                <Badge variant="destructive" className="gap-1">
                  <AlertTriangle className="h-3.5 w-3.5" /> {validationResult.errorCount} Errors
                </Badge>
              )}
            </div>
          </CardHeader>

          <CardContent className="space-y-4 text-xs">
            {validationResult.errors.length > 0 ? (
              <div className="space-y-2">
                <h4 className="font-semibold text-destructive">Row Validation Errors ({validationResult.errors.length})</h4>
                <Table>
                  <TableHeader>
                    <TableRow className="bg-destructive/10">
                      <TableHead className="text-xs">Row #</TableHead>
                      <TableHead className="text-xs">SKU</TableHead>
                      <TableHead className="text-xs">Field</TableHead>
                      <TableHead className="text-xs">Error Description</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {validationResult.errors.map((err, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="font-bold text-xs">Row {err.rowNumber}</TableCell>
                        <TableCell className="font-mono text-xs">{err.sku}</TableCell>
                        <TableCell className="capitalize text-xs">{err.field}</TableCell>
                        <TableCell className="text-red-500 font-medium text-xs">{err.message}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="p-4 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 font-semibold text-center">
                ✅ All {validationResult.validCount} product rows passed validation! Ready to import.
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

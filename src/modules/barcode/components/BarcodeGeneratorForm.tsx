"use client";

import * as React from "react";
import { Wand2, Copy, Check, Barcode as BarcodeIcon, Loader2 } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BarcodeGeneratorService } from "../services/barcode-generator.service";
import { validateBarcode } from "../validators/checksum-validator";
import { BarcodeType } from "@/types/prisma-enums";

interface BarcodeGeneratorFormProps {
  products: { id: string; name: string; sku: string }[];
  onSubmit: (data: { productId: string; barcode: string; type: BarcodeType; isPrimary: boolean }) => Promise<void>;
  isLoading?: boolean;
}

export function BarcodeGeneratorForm({ products, onSubmit, isLoading = false }: BarcodeGeneratorFormProps) {
  const [selectedProductId, setSelectedProductId] = React.useState<string>(products[0]?.id || "");
  const [format, setFormat] = React.useState<BarcodeType>("EAN13");
  const [generatedCode, setGeneratedCode] = React.useState<string>("");
  const [isPrimary, setIsPrimary] = React.useState(true);
  const [copied, setCopied] = React.useState(false);

  const handleGenerate = async () => {
    let code = "";
    if (format === "EAN13") {
      code = BarcodeGeneratorService.generateEAN13("890");
    } else if (format === "EAN8") {
      code = BarcodeGeneratorService.generateEAN8("99");
    } else if (format === "INTERNAL") {
      code = await BarcodeGeneratorService.generateInternalBarcode("store_delhi_01");
    } else {
      const prod = products.find((p) => p.id === selectedProductId);
      code = BarcodeGeneratorService.generateCode128(prod?.sku || "SKU");
    }

    setGeneratedCode(code);
  };

  React.useEffect(() => {
    if (products.length > 0 && !generatedCode) {
      handleGenerate();
    }
  }, [products]);

  const handleCopy = () => {
    if (!generatedCode) return;
    navigator.clipboard.writeText(generatedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductId || !generatedCode) return;
    onSubmit({
      productId: selectedProductId,
      barcode: generatedCode,
      type: format,
      isPrimary,
    });
  };

  const validation = validateBarcode(generatedCode, format);

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl mx-auto pb-12">
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <Wand2 className="h-5 w-5 text-emerald-600" /> Automatic Barcode Generator
          </CardTitle>
          <CardDescription className="text-xs">
            Generate EAN-13, EAN-8, or internal barcode sequences with valid checksum digits
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-semibold">Target Product SKU *</label>
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="w-full h-10 rounded-lg border bg-background px-3 text-xs text-foreground focus:outline-none"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold">Barcode Standard Format *</label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as BarcodeType)}
                className="w-full h-10 rounded-lg border bg-background px-3 text-xs text-foreground focus:outline-none"
              >
                <option value="EAN13">EAN-13 (Standard Retail - 13 Digits)</option>
                <option value="EAN8">EAN-8 (Compact Retail - 8 Digits)</option>
                <option value="INTERNAL">Internal Store Code (200 Series)</option>
                <option value="CODE128">Code 128 (Alphanumeric)</option>
              </select>
            </div>
          </div>

          {/* Generated Code Display Box */}
          <div className="p-6 rounded-xl border bg-muted/20 text-center space-y-4">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Generated Barcode</span>
            
            <div className="flex items-center justify-center gap-3">
              <div className="text-3xl font-extrabold font-mono tracking-widest text-emerald-600">
                {generatedCode || "— — —"}
              </div>
              <Button type="button" variant="outline" size="sm" onClick={handleCopy} className="h-9 px-2">
                {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>

            {/* Checksum Status Indicator */}
            {validation.isValid ? (
              <p className="text-xs font-semibold text-emerald-600">
                ✅ Checksum verified valid for format {format}
              </p>
            ) : (
              <p className="text-xs font-semibold text-red-500">
                ⚠️ {validation.message || "Invalid checksum format"}
              </p>
            )}

            <div className="pt-2">
              <Button type="button" variant="outline" size="sm" onClick={handleGenerate} className="gap-1.5 text-xs font-semibold">
                <Wand2 className="h-4 w-4 text-emerald-600" /> Regenerate Sequence
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t">
            <label className="flex items-center gap-2 cursor-pointer font-semibold">
              <input
                type="checkbox"
                checked={isPrimary}
                onChange={(e) => setIsPrimary(e.target.checked)}
                className="rounded border-muted text-emerald-600"
              />
              <span>Set as Primary Barcode for Product</span>
            </label>

            <Button type="submit" disabled={isLoading || !generatedCode || !validation.isValid} variant="emerald" className="h-10 px-6 font-bold">
              {isLoading ? (
                <div className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Assigning Barcode...</span>
                </div>
              ) : (
                "Save & Assign Barcode to SKU"
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}

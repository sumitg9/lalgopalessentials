"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Wand2, Plus, Trash2, Loader2, ImagePlus, Percent, TrendingUp, Sparkles, AlertTriangle, Calculator } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { productSchema, ProductFormValues } from "../validations/product.schema";
import { generateAutomaticSKU } from "../utils/sku-generator";

interface CategoryOption { id: string; name: string; }
interface BrandOption { id: string; name: string; }
interface UnitOption { id: string; name: string; shortName: string; }

interface ProductFormProps {
  initialValues?: Partial<ProductFormValues>;
  categories: CategoryOption[];
  brands: BrandOption[];
  units: UnitOption[];
  onSubmit: (values: ProductFormValues) => Promise<void>;
  isLoading?: boolean;
  isEditMode?: boolean;
}

export function ProductForm({
  initialValues,
  categories,
  brands,
  units,
  onSubmit,
  isLoading = false,
  isEditMode = false,
}: ProductFormProps) {
  const {
    register,
    handleSubmit,
    setValue,
    reset,
    watch,
    formState: { errors },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: initialValues?.name || "",
      sku: initialValues?.sku || "",
      description: initialValues?.description || "",
      categoryId: initialValues?.categoryId || "",
      brandId: initialValues?.brandId || "",
      unitId: initialValues?.unitId || "",
      purchasePrice: initialValues?.purchasePrice ?? 0,
      sellingPrice: initialValues?.sellingPrice ?? 0,
      mrp: initialValues?.mrp ?? 0,
      taxRate: initialValues?.taxRate ?? 0,
      minimumStock: initialValues?.minimumStock ?? 5,
      maximumStock: initialValues?.maximumStock ?? 100,
      reorderQuantity: initialValues?.reorderQuantity ?? 10,
      trackInventory: initialValues?.trackInventory ?? true,
      allowNegativeStock: initialValues?.allowNegativeStock ?? false,
      hasExpiry: initialValues?.hasExpiry ?? false,
      isActive: initialValues?.isActive ?? true,
      barcode: initialValues?.barcode || "",
      barcodeType: initialValues?.barcodeType || "CODE128",
      variants: initialValues?.variants || [],
      images: initialValues?.images || [],
    },
  });

  React.useEffect(() => {
    if (initialValues) {
      reset({
        name: initialValues.name || "",
        sku: initialValues.sku || "",
        description: initialValues.description || "",
        categoryId: initialValues.categoryId || "",
        brandId: initialValues.brandId || "",
        unitId: initialValues.unitId || "",
        purchasePrice: initialValues.purchasePrice ?? 0,
        sellingPrice: initialValues.sellingPrice ?? 0,
        mrp: initialValues.mrp ?? 0,
        taxRate: initialValues.taxRate ?? 0,
        minimumStock: initialValues.minimumStock ?? 5,
        maximumStock: initialValues.maximumStock ?? 100,
        reorderQuantity: initialValues.reorderQuantity ?? 10,
        trackInventory: initialValues.trackInventory ?? true,
        allowNegativeStock: initialValues.allowNegativeStock ?? false,
        hasExpiry: initialValues.hasExpiry ?? false,
        isActive: initialValues.isActive ?? true,
        barcode: initialValues.barcode || "",
        barcodeType: initialValues.barcodeType || "CODE128",
        variants: initialValues.variants || [],
        images: initialValues.images || [],
      });
    }
  }, [initialValues, reset]);

  const selectedCategory = watch("categoryId");
  const selectedBrand = watch("brandId");
  const productName = watch("name");
  const variants = watch("variants") || [];
  const images = watch("images") || [];

  const purchasePrice = Number(watch("purchasePrice") || 0);
  const sellingPrice = Number(watch("sellingPrice") || 0);
  const mrp = Number(watch("mrp") || 0);

  const [customDiscountPct, setCustomDiscountPct] = React.useState<string>("");
  const [customMarkupPct, setCustomMarkupPct] = React.useState<string>("");

  // 1. Auto discount percentage from MRP
  const discountFromMrp = React.useMemo(() => {
    if (mrp > 0 && sellingPrice > 0) {
      const discountAmount = mrp - sellingPrice;
      const discountPercent = Math.round(((mrp - sellingPrice) / mrp) * 1000) / 10;
      return {
        discountAmount: Math.round(discountAmount * 100) / 100,
        discountPercent,
        isDiscount: discountAmount > 0,
        isOverMrp: discountAmount < 0,
      };
    }
    return null;
  }, [mrp, sellingPrice]);

  // 2. Profit / Margin compared with Purchase and Selling Price
  const profitAnalysis = React.useMemo(() => {
    if (purchasePrice > 0 && sellingPrice > 0) {
      const profitAmount = Math.round((sellingPrice - purchasePrice) * 100) / 100;
      const markupPercent = Math.round(((sellingPrice - purchasePrice) / purchasePrice) * 1000) / 10;
      const marginPercent = Math.round(((sellingPrice - purchasePrice) / sellingPrice) * 1000) / 10;
      return {
        profitAmount,
        markupPercent,
        marginPercent,
        isProfit: profitAmount >= 0,
      };
    }
    return null;
  }, [purchasePrice, sellingPrice]);

  // Auto-apply target discount on MRP -> calculates Selling Price
  const handleApplyDiscountOnMrp = (pct: number) => {
    if (!mrp || mrp <= 0) return;
    const computedSelling = Math.max(0, Math.round(mrp * (1 - pct / 100) * 100) / 100);
    setValue("sellingPrice", computedSelling, { shouldValidate: true });
  };

  // Auto-apply target markup on Purchase Price -> calculates Selling Price
  const handleApplyMarkupOnPurchase = (pct: number) => {
    if (!purchasePrice || purchasePrice <= 0) return;
    const computedSelling = Math.max(0, Math.round(purchasePrice * (1 + pct / 100) * 100) / 100);
    setValue("sellingPrice", computedSelling, { shouldValidate: true });
  };

  const handleGenerateSKU = () => {
    const catObj = categories.find((c) => c.id === selectedCategory);
    const brandObj = brands.find((b) => b.id === selectedBrand);
    const autoSku = generateAutomaticSKU(catObj?.name, brandObj?.name, productName);
    setValue("sku", autoSku, { shouldValidate: true });
  };

  const addVariant = () => {
    const nextIndex = variants.length + 1;
    const newVariant = {
      name: `Variant ${nextIndex}`,
      sku: `${watch("sku") || "SKU"}-V${nextIndex}`,
      purchasePrice: watch("purchasePrice") || 0,
      sellingPrice: watch("sellingPrice") || 0,
      mrp: watch("mrp") || 0,
      isActive: true,
    };
    setValue("variants", [...variants, newVariant]);
  };

  const removeVariant = (index: number) => {
    setValue("variants", variants.filter((_, i) => i !== index));
  };

  const addMockImage = () => {
    const sampleImages = [
      "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=400&q=80",
      "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80",
    ];
    const newUrl = sampleImages[images.length % sampleImages.length];
    setValue("images", [...images, newUrl]);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Section 1: Basic Information */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-bold">1. Basic Information</CardTitle>
          <CardDescription className="text-xs">Product title, SKU, category, brand, unit, and details</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-semibold text-foreground">Product Name *</label>
              <Input
                {...register("name")}
                placeholder="e.g. Basmati Rice 5kg Pack"
                className="h-10 text-xs"
              />
              {errors.name && <p className="text-red-500 text-[11px]">{errors.name.message}</p>}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="font-semibold text-foreground">SKU Code *</label>
                <button
                  type="button"
                  onClick={handleGenerateSKU}
                  className="text-[11px] text-emerald-600 font-semibold hover:underline flex items-center gap-1"
                >
                  <Wand2 className="h-3 w-3" /> Auto Generate
                </button>
              </div>
              <Input
                {...register("sku")}
                placeholder="e.g. SKU-GRC-001"
                className="h-10 text-xs font-mono"
              />
              {errors.sku && <p className="text-red-500 text-[11px]">{errors.sku.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="font-semibold text-foreground">Category</label>
              <select
                {...register("categoryId")}
                className="w-full h-10 rounded-lg border bg-background px-3 text-xs text-foreground focus:outline-none"
              >
                <option value="">Select Category...</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-foreground">Brand</label>
              <select
                {...register("brandId")}
                className="w-full h-10 rounded-lg border bg-background px-3 text-xs text-foreground focus:outline-none"
              >
                <option value="">Select Brand...</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-foreground">Unit of Measure</label>
              <select
                {...register("unitId")}
                className="w-full h-10 rounded-lg border bg-background px-3 text-xs text-foreground focus:outline-none"
              >
                <option value="">Select Unit...</option>
                {units.map((u) => (
                  <option key={u.id} value={u.id}>{u.name} ({u.shortName})</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="font-semibold text-foreground">Description</label>
            <textarea
              {...register("description")}
              placeholder="Enter product description, ingredients, or storage guidelines..."
              rows={3}
              className="w-full rounded-lg border bg-background p-2 text-xs text-foreground focus:outline-none"
            />
          </div>
        </CardContent>
      </Card>

      {/* Section 2: Pricing & Auto-Discount Calculator */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <Calculator className="h-4 w-4 text-emerald-600" />
                <span>2. Pricing & Auto Discount Calculations</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Enter Purchase Price, Selling Price, and MRP. Discounts and profit margins are calculated automatically.
              </CardDescription>
            </div>

            {/* Quick Live Badges */}
            <div className="flex flex-wrap items-center gap-2">
              {discountFromMrp?.isDiscount && (
                <Badge variant="success" className="gap-1 font-bold text-xs py-1 px-2.5">
                  <Percent className="h-3 w-3" /> {discountFromMrp.discountPercent}% OFF MRP
                </Badge>
              )}
              {profitAnalysis?.isProfit && (
                <Badge variant="outline" className="gap-1 font-bold text-xs py-1 px-2.5 border-emerald-500/30 text-emerald-600 bg-emerald-500/10">
                  <TrendingUp className="h-3 w-3" /> +{profitAnalysis.markupPercent}% Profit
                </Badge>
              )}
              {profitAnalysis && !profitAnalysis.isProfit && (
                <Badge variant="destructive" className="gap-1 font-bold text-xs py-1 px-2.5">
                  <AlertTriangle className="h-3 w-3" /> Loss (-{Math.abs(profitAnalysis.markupPercent)}%)
                </Badge>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 text-xs">
          {/* Main Price Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="font-semibold text-foreground flex items-center justify-between">
                <span>Purchase Cost (₹)</span>
                <span className="text-[10px] text-muted-foreground">Supplier Cost</span>
              </label>
              <Input
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                {...register("purchasePrice")}
                className="h-10 text-xs font-mono"
              />
              {errors.purchasePrice && <p className="text-red-500 text-[11px]">{errors.purchasePrice.message}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-foreground flex items-center justify-between">
                <span className="text-emerald-600 font-bold">Selling Price (₹) *</span>
                <span className="text-[10px] text-emerald-600 font-semibold">Store Billed Price</span>
              </label>
              <Input
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                {...register("sellingPrice")}
                className="h-10 text-xs font-mono font-bold text-emerald-600 border-emerald-500/40 focus-visible:ring-emerald-500"
              />
              {errors.sellingPrice && <p className="text-red-500 text-[11px]">{errors.sellingPrice.message}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-foreground flex items-center justify-between">
                <span>MRP / Max Retail Price (₹)</span>
                <span className="text-[10px] text-muted-foreground">Package Printed MRP</span>
              </label>
              <Input
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                {...register("mrp")}
                className="h-10 text-xs font-mono"
              />
              {errors.mrp && <p className="text-red-500 text-[11px]">{errors.mrp.message}</p>}
            </div>
          </div>

          {/* Live Auto-Calculated Metrics Breakdown Box */}
          <div className="p-3.5 rounded-xl border bg-muted/20 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Metric 1: Customer Discount from MRP */}
              <div className="p-2.5 rounded-lg bg-card border space-y-0.5">
                <span className="text-[11px] text-muted-foreground font-medium">Customer Discount vs MRP</span>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-sm font-extrabold text-foreground">
                    {discountFromMrp ? `${discountFromMrp.discountPercent}% OFF` : "0% OFF"}
                  </span>
                  {discountFromMrp && discountFromMrp.isDiscount && (
                    <span className="text-[11px] text-emerald-600 font-semibold">
                      (Save ₹{discountFromMrp.discountAmount})
                    </span>
                  )}
                </div>
                {discountFromMrp?.isOverMrp && (
                  <p className="text-[10px] text-amber-600 font-semibold">
                    Selling price exceeds MRP by ₹{Math.abs(discountFromMrp.discountAmount)}
                  </p>
                )}
              </div>

              {/* Metric 2: Profit Markup over Purchase Cost */}
              <div className="p-2.5 rounded-lg bg-card border space-y-0.5">
                <span className="text-[11px] text-muted-foreground font-medium">Profit Markup over Cost</span>
                <div className="flex items-baseline gap-1.5">
                  <span className={`text-sm font-extrabold ${profitAnalysis?.isProfit ? "text-emerald-600" : "text-red-500"}`}>
                    {profitAnalysis ? `${profitAnalysis.markupPercent > 0 ? "+" : ""}${profitAnalysis.markupPercent}%` : "—"}
                  </span>
                  {profitAnalysis && (
                    <span className={`text-[11px] font-semibold ${profitAnalysis.isProfit ? "text-muted-foreground" : "text-red-500"}`}>
                      (₹{profitAnalysis.profitAmount} / unit)
                    </span>
                  )}
                </div>
              </div>

              {/* Metric 3: Gross Profit Margin */}
              <div className="p-2.5 rounded-lg bg-card border space-y-0.5">
                <span className="text-[11px] text-muted-foreground font-medium">Gross Profit Margin</span>
                <div className="flex items-baseline gap-1.5">
                  <span className={`text-sm font-extrabold ${profitAnalysis?.isProfit ? "text-foreground" : "text-red-500"}`}>
                    {profitAnalysis ? `${profitAnalysis.marginPercent}%` : "—"}
                  </span>
                  <span className="text-[10px] text-muted-foreground">on revenue</span>
                </div>
              </div>
            </div>

            {/* Quick Auto-Calculate Preset Buttons */}
            <div className="space-y-2 pt-1 border-t border-muted">
              {/* Presets Row 1: Auto Discount % from MRP */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1">
                  <Sparkles className="h-3 w-3 text-emerald-600" /> Auto-set Discount from MRP:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[5, 10, 15, 20, 25, 30, 50].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => handleApplyDiscountOnMrp(pct)}
                      disabled={!mrp || mrp <= 0}
                      className="px-2 py-1 rounded-md text-[11px] font-bold bg-card hover:bg-emerald-600 hover:text-white border border-muted hover:border-emerald-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                      title={`Calculate selling price with ${pct}% discount on MRP`}
                    >
                      {pct}% OFF
                    </button>
                  ))}
                </div>
              </div>

              {/* Presets Row 2: Auto Markup % on Purchase Cost */}
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <span className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1">
                  <TrendingUp className="h-3 w-3 text-blue-600" /> Auto-set Markup on Cost:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[10, 15, 20, 25, 30, 40, 50, 100].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => handleApplyMarkupOnPurchase(pct)}
                      disabled={!purchasePrice || purchasePrice <= 0}
                      className="px-2 py-1 rounded-md text-[11px] font-bold bg-card hover:bg-blue-600 hover:text-white border border-muted hover:border-blue-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                      title={`Calculate selling price with +${pct}% markup on purchase cost`}
                    >
                      +{pct}% Cost
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Section 3: Inventory Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-bold">3. Inventory Thresholds & Controls</CardTitle>
          <CardDescription className="text-xs">Stock tracking options and alert limits</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-xs">
          <div className="flex flex-wrap gap-6 pt-1">
            <label className="flex items-center gap-2 cursor-pointer font-medium">
              <input type="checkbox" {...register("trackInventory")} className="rounded border-muted text-emerald-600" />
              <span>Track Inventory</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer font-medium">
              <input type="checkbox" {...register("allowNegativeStock")} className="rounded border-muted text-emerald-600" />
              <span>Allow Negative Stock</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer font-medium">
              <input type="checkbox" {...register("hasExpiry")} className="rounded border-muted text-emerald-600" />
              <span>Has Expiry Date</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="space-y-1.5">
              <label className="font-semibold text-foreground">Minimum Stock Limit</label>
              <Input type="number" {...register("minimumStock")} className="h-10 text-xs" />
            </div>
            <div className="space-y-1.5">
              <label className="font-semibold text-foreground">Maximum Stock Capacity</label>
              <Input type="number" {...register("maximumStock")} className="h-10 text-xs" />
            </div>
            <div className="space-y-1.5">
              <label className="font-semibold text-foreground">Reorder Quantity</label>
              <Input type="number" {...register("reorderQuantity")} className="h-10 text-xs" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Section 4: Barcode */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-bold">4. Barcode Mapping</CardTitle>
          <CardDescription className="text-xs">Primary barcode for hardware/camera POS scanning</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1.5">
            <label className="font-semibold text-foreground">Primary Barcode Number</label>
            <Input {...register("barcode")} placeholder="e.g. 8901001000011" className="h-10 text-xs font-mono" />
          </div>
          <div className="space-y-1.5">
            <label className="font-semibold text-foreground">Barcode Type</label>
            <select
              {...register("barcodeType")}
              className="w-full h-10 rounded-lg border bg-background px-3 text-xs text-foreground focus:outline-none"
            >
              <option value="CODE128">CODE128 (Standard POS)</option>
              <option value="EAN13">EAN-13</option>
              <option value="UPCA">UPC-A</option>
              <option value="QR">QR Code</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Section 5: Variants Manager */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div>
            <CardTitle className="text-base font-bold">5. Product Variants</CardTitle>
            <CardDescription className="text-xs">Size, weight, or color variations (e.g. 1kg, 5kg)</CardDescription>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={addVariant} className="gap-1 text-xs">
            <Plus className="h-3.5 w-3.5" /> Add Variant
          </Button>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          {variants.length === 0 ? (
            <p className="text-muted-foreground text-center py-4">No product variants added.</p>
          ) : (
            variants.map((v, index) => (
              <div key={index} className="flex flex-col sm:flex-row items-center gap-3 p-3 rounded-lg border bg-muted/20">
                <Input
                  placeholder="Variant Name"
                  value={v.name}
                  onChange={(e) => {
                    const updated = [...variants];
                    updated[index].name = e.target.value;
                    setValue("variants", updated);
                  }}
                  className="h-8 text-xs flex-1"
                />
                <Input
                  placeholder="Variant SKU"
                  value={v.sku}
                  onChange={(e) => {
                    const updated = [...variants];
                    updated[index].sku = e.target.value;
                    setValue("variants", updated);
                  }}
                  className="h-8 text-xs font-mono w-32"
                />
                <Input
                  type="number"
                  placeholder="Selling Price"
                  value={v.sellingPrice}
                  onChange={(e) => {
                    const updated = [...variants];
                    updated[index].sellingPrice = Number(e.target.value);
                    setValue("variants", updated);
                  }}
                  className="h-8 text-xs w-28"
                />
                <button
                  type="button"
                  onClick={() => removeVariant(index)}
                  className="p-1.5 text-muted-foreground hover:text-destructive transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Section 6: Image Gallery */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div>
            <CardTitle className="text-base font-bold">6. Product Images</CardTitle>
            <CardDescription className="text-xs">Product gallery and primary display thumbnail</CardDescription>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={addMockImage} className="gap-1 text-xs">
            <ImagePlus className="h-3.5 w-3.5" /> Add Image
          </Button>
        </CardHeader>
        <CardContent className="text-xs">
          {images.length === 0 ? (
            <p className="text-muted-foreground text-center py-4">No product images attached.</p>
          ) : (
            <div className="flex flex-wrap gap-3">
              {images.map((url, idx) => (
                <div key={idx} className="relative h-20 w-20 rounded-lg border bg-muted overflow-hidden group">
                  <img src={url} alt={`Product ${idx}`} className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setValue("images", images.filter((_, i) => i !== idx))}
                    className="absolute top-1 right-1 h-5 w-5 bg-black/60 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Submit Controls */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t">
        <label className="flex items-center gap-2 cursor-pointer font-semibold text-xs mr-auto">
          <input type="checkbox" {...register("isActive")} className="rounded border-muted text-emerald-600" />
          <span>Active Product SKU</span>
        </label>

        <Button type="submit" disabled={isLoading} variant="emerald" className="h-11 px-6 font-bold text-sm">
          {isLoading ? (
            <div className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Saving Product SKU...</span>
            </div>
          ) : isEditMode ? (
            "Update Product SKU"
          ) : (
            "Save & Publish Product SKU"
          )}
        </Button>
      </div>
    </form>
  );
}

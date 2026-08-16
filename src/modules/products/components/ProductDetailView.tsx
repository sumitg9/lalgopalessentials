"use client";

import * as React from "react";
import Link from "next/link";
import { Edit, Copy, Trash2, Tag, Layers, Barcode, ShieldAlert } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { ProductDetail } from "@/types/product.types";
import { formatCurrency } from "@/lib/utils";
import { PermissionGate } from "@/components/auth/PermissionGate";

interface ProductDetailViewProps {
  product: ProductDetail;
  onToggleStatus: (isActive: boolean) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

export function ProductDetailView({
  product,
  onToggleStatus,
  onDuplicate,
  onDelete,
}: ProductDetailViewProps) {
  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b pb-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">{product.name}</h1>
            <Badge variant={product.isActive ? "success" : "destructive"}>
              {product.isActive ? "Active" : "Inactive"}
            </Badge>
          </div>
          <p className="text-xs font-mono text-muted-foreground mt-1">
            SKU: <strong className="text-foreground">{product.sku}</strong> | Category: <strong>{product.categoryName || "General"}</strong> | Brand: <strong>{product.brandName || "General"}</strong>
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <PermissionGate permission="products.update">
            <Link href={`/products/${product.id}/edit`}>
              <Button variant="emerald" size="sm" className="gap-1.5 text-xs font-semibold">
                <Edit className="h-3.5 w-3.5" /> Edit Product
              </Button>
            </Link>

            <Button variant="outline" size="sm" onClick={onDuplicate} className="gap-1.5 text-xs">
              <Copy className="h-3.5 w-3.5" /> Duplicate
            </Button>

            <Button
              variant={product.isActive ? "destructive" : "outline"}
              size="sm"
              onClick={() => onToggleStatus(!product.isActive)}
              className="text-xs"
            >
              {product.isActive ? "Deactivate" : "Activate"}
            </Button>
          </PermissionGate>

          <PermissionGate permission="products.delete">
            <Button variant="destructive" size="sm" onClick={onDelete} className="gap-1.5 text-xs">
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </Button>
          </PermissionGate>
        </div>
      </div>

      {/* Main Product Info & Pricing Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Image Gallery & Description */}
        <Card className="col-span-1">
          <CardHeader>
            <CardTitle className="text-base font-bold">Product Media</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="h-48 w-full rounded-xl bg-muted border overflow-hidden flex items-center justify-center">
              {product.images.length > 0 ? (
                <img src={product.images[0].url} alt={product.name} className="h-full w-full object-cover" />
              ) : (
                <div className="text-center text-muted-foreground text-xs p-4">
                  <Tag className="mx-auto h-8 w-8 text-muted-foreground/60 mb-1" />
                  <span>No image uploaded</span>
                </div>
              )}
            </div>

            {product.description && (
              <div className="space-y-1">
                <h4 className="text-xs font-semibold text-muted-foreground uppercase">Description</h4>
                <p className="text-xs text-foreground leading-relaxed">{product.description}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right Column: Pricing & Inventory Thresholds */}
        <div className="col-span-1 lg:col-span-2 space-y-6">
          {/* Pricing Card */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-base font-bold">Pricing & Profit Margins</CardTitle>
              {product.mrp > product.sellingPrice && (
                <span className="text-xs font-bold text-emerald-600 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 rounded-full">
                  {Math.round(((product.mrp - product.sellingPrice) / product.mrp) * 1000) / 10}% OFF MRP
                </span>
              )}
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-3 rounded-lg border bg-muted/20">
                  <span className="text-muted-foreground">Selling Price</span>
                  <p className="text-xl font-extrabold text-emerald-600 mt-1">{formatCurrency(product.sellingPrice)}</p>
                </div>

                <div className="p-3 rounded-lg border bg-muted/20">
                  <span className="text-muted-foreground">Purchase Cost</span>
                  <p className="text-lg font-bold text-foreground mt-1">{formatCurrency(product.purchasePrice)}</p>
                </div>

                <div className="p-3 rounded-lg border bg-muted/20">
                  <span className="text-muted-foreground">MRP</span>
                  <p className="text-lg font-bold text-muted-foreground mt-1 line-through">{formatCurrency(product.mrp)}</p>
                </div>
              </div>

              {/* Profit & Margin Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t">
                <div className="flex items-center justify-between p-2.5 rounded-lg bg-muted/30">
                  <span className="text-muted-foreground font-medium">Customer Discount vs MRP:</span>
                  <span className="font-bold text-foreground">
                    {product.mrp > product.sellingPrice
                      ? `${Math.round(((product.mrp - product.sellingPrice) / product.mrp) * 1000) / 10}% OFF (Save ${formatCurrency(product.mrp - product.sellingPrice)})`
                      : "0% (Billed at MRP)"}
                  </span>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-lg bg-muted/30">
                  <span className="text-muted-foreground font-medium">Profit Markup over Purchase:</span>
                  <span className={`font-bold ${product.sellingPrice >= product.purchasePrice ? "text-emerald-600" : "text-red-500"}`}>
                    {product.purchasePrice > 0
                      ? `+${Math.round(((product.sellingPrice - product.purchasePrice) / product.purchasePrice) * 1000) / 10}% (+${formatCurrency(product.sellingPrice - product.purchasePrice)})`
                      : "—"}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Inventory Controls Card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-bold">Inventory Rules & Thresholds</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div>
                <span className="text-muted-foreground">Track Inventory</span>
                <p className="font-semibold text-foreground mt-0.5">{product.trackInventory ? "Yes" : "No"}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Minimum Stock</span>
                <p className="font-semibold text-foreground mt-0.5">{product.minimumStock} {product.unitName}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Maximum Stock</span>
                <p className="font-semibold text-foreground mt-0.5">{product.maximumStock} {product.unitName}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Reorder Quantity</span>
                <p className="font-semibold text-foreground mt-0.5">{product.reorderQuantity} {product.unitName}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Barcode & Variants Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Barcodes Card */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <Barcode className="h-5 w-5 text-emerald-600" /> Barcodes
            </CardTitle>
            <div className="flex items-center gap-1">
              <Link href="/barcodes/generate">
                <Button variant="outline" size="sm" className="h-7 px-2 text-[11px] font-semibold gap-1">
                  Generate EAN-13
                </Button>
              </Link>
              <Link href="/barcodes/print">
                <Button variant="outline" size="sm" className="h-7 px-2 text-[11px] font-semibold gap-1">
                  Print Labels
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Barcode</TableHead>
                  <TableHead className="text-xs">Type</TableHead>
                  <TableHead className="text-xs text-right">Primary</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {product.barcodes.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-xs text-muted-foreground py-4">No barcodes assigned</TableCell>
                  </TableRow>
                ) : (
                  product.barcodes.map((b) => (
                    <TableRow key={b.id}>
                      <TableCell className="font-mono text-xs font-semibold">{b.barcode}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{b.type}</TableCell>
                      <TableCell className="text-right">
                        {b.isPrimary && <Badge variant="success" className="text-[10px]">Primary</Badge>}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Variants Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <Layers className="h-5 w-5 text-emerald-600" /> Product Variants
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Variant Name</TableHead>
                  <TableHead className="text-xs">SKU</TableHead>
                  <TableHead className="text-xs text-right">Selling Price</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {product.variants.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-xs text-muted-foreground py-4">No variants configured</TableCell>
                  </TableRow>
                ) : (
                  product.variants.map((v) => (
                    <TableRow key={v.id}>
                      <TableCell className="font-semibold text-xs">{v.name}</TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">{v.sku}</TableCell>
                      <TableCell className="text-xs text-right font-bold text-emerald-600">{formatCurrency(v.sellingPrice)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

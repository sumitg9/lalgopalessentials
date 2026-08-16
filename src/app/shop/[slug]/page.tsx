import * as React from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronRight, Home, ShoppingBag, ShieldCheck, Tag, Info, ArrowLeft } from "lucide-react";
import { CustomerCatalogService } from "@/modules/portal/services/customer-catalog.service";
import { ProductImageGallery } from "@/modules/portal/components/ProductImageGallery";
import { ProductPurchaseBox } from "@/modules/portal/components/ProductPurchaseBox";
import { RelatedProductsGrid } from "@/modules/portal/components/RelatedProductsGrid";
import { MobileStickyPurchaseBar } from "@/modules/portal/components/MobileStickyPurchaseBar";
import { CustomerChatbotWidget } from "@/modules/portal/components/CustomerChatbotWidget";
import { CustomerPortalHeader } from "@/modules/portal/components/CustomerPortalHeader";
import { Metadata } from "next";

interface ProductPageProps {
  params: {
    slug: string;
  };
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const product = await CustomerCatalogService.getProductBySlugOrId(params.slug);
  if (!product) {
    return { title: "Product Not Found | Lalgopal Essentials" };
  }

  return {
    title: `${product.name} | Lalgopal Essentials Siliguri`,
    description:
      product.description ||
      `Buy ${product.name} online at Lalgopal Essentials, South Deshbandhu Para, Siliguri. Best price ₹${product.sellingPrice}.`,
    openGraph: {
      title: product.name,
      description: `Buy ${product.name} for ₹${product.sellingPrice} at Lalgopal Essentials Siliguri.`,
      images: product.primaryImage ? [product.primaryImage] : [],
    },
  };
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const product = await CustomerCatalogService.getProductBySlugOrId(params.slug);

  if (!product) {
    notFound();
  }

  const relatedProducts = await CustomerCatalogService.getRelatedProducts(
    product.id,
    product.category?.id,
    product.brand?.id
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col pb-16">
      <CustomerPortalHeader />

      <main className="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-6 space-y-8 flex-1">
        {/* Top Breadcrumb Bar */}
        <nav className="flex items-center gap-2 text-xs text-slate-500 overflow-x-auto py-1">
        <Link href="/account" className="flex items-center gap-1 hover:text-slate-900 transition-colors">
          <Home className="h-3.5 w-3.5" />
          <span>Home</span>
        </Link>
        <ChevronRight className="h-3 w-3 text-slate-400" />
        <Link href="/shop" className="hover:text-slate-900 transition-colors">
          Shop Catalog
        </Link>
        {product.category && (
          <>
            <ChevronRight className="h-3 w-3 text-slate-400" />
            <Link
              href={`/shop?category=${product.category.id}`}
              className="hover:text-slate-900 transition-colors truncate max-w-[150px]"
            >
              {product.category.name}
            </Link>
          </>
        )}
        <ChevronRight className="h-3 w-3 text-slate-400" />
        <span className="text-slate-900 font-semibold truncate max-w-[200px]">{product.name}</span>
      </nav>

      {/* Main Two-Column Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Multi-Image Gallery (5 cols) */}
        <div className="lg:col-span-5">
          <ProductImageGallery
            images={product.images}
            productName={product.name}
            discountPercentage={product.discountPercentage}
          />
        </div>

        {/* Right Column: Interactive Purchase Box (7 cols) */}
        <div className="lg:col-span-7">
          <ProductPurchaseBox product={product} />
        </div>
      </div>

      {/* Product Information & Specifications Table */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8 text-slate-900 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
          <Info className="h-5 w-5 text-emerald-600" />
          <h2 className="text-base font-bold text-slate-900 tracking-tight">Product Specifications</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Product SKU</span>
            <p className="font-mono font-bold text-slate-800">{product.sku}</p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Department / Category</span>
            <p className="font-bold text-slate-800">{product.category?.name || "General Department"}</p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Brand</span>
            <p className="font-bold text-slate-800">{product.brand?.name || "Direct Sourced"}</p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Unit of Measurement</span>
            <p className="font-bold text-slate-800">{product.unitName}</p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Store Location</span>
            <p className="font-bold text-emerald-700">South Deshbandhu Para, Siliguri</p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Fulfillment Method</span>
            <p className="font-bold text-slate-800">Express Delivery & In-Store Pickup</p>
          </div>
        </div>
      </div>

      {/* Related Products Recommendations */}
      <RelatedProductsGrid products={relatedProducts} />

      {/* Mobile Sticky Purchase Bar */}
      <MobileStickyPurchaseBar product={product} />
      </main>

      {/* Floating Support Chatbot */}
      <CustomerChatbotWidget />
    </div>
  );
}

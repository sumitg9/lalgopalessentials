"use client";

import * as React from "react";
import { ShoppingBag, Sparkles, Tag, ChevronLeft, ChevronRight } from "lucide-react";

interface ProductImageGalleryProps {
  images: string[];
  productName: string;
  discountPercentage: number;
}

export function ProductImageGallery({ images, productName, discountPercentage }: ProductImageGalleryProps) {
  const [activeIndex, setActiveIndex] = React.useState(0);

  const displayImages = images.length > 0 ? images : [];
  const currentImage = displayImages[activeIndex] || null;

  return (
    <div className="space-y-4">
      {/* Main Image Stage */}
      <div className="relative aspect-square w-full overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 flex items-center justify-center shadow-xs">
        {/* Discount Badge */}
        {discountPercentage > 0 && (
          <div className="absolute left-4 top-4 z-10 flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1 text-xs font-black uppercase tracking-wider text-white shadow-xs">
            <Tag className="h-3.5 w-3.5" />
            <span>{discountPercentage}% OFF</span>
          </div>
        )}

        {currentImage ? (
          <img
            src={currentImage}
            alt={productName}
            className="max-h-full max-w-full object-contain mix-blend-multiply transition-all duration-300 hover:scale-105"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-slate-400">
            <ShoppingBag className="h-24 w-24 opacity-30" />
            <span className="text-xs uppercase font-bold tracking-wider mt-2 text-slate-400">Essential Product</span>
          </div>
        )}

        {/* Carousel arrows if multiple images */}
        {displayImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => setActiveIndex((i) => (i === 0 ? displayImages.length - 1 : i - 1))}
              className="absolute left-3 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-white border border-slate-200 text-slate-700 flex items-center justify-center hover:bg-slate-50 transition-colors shadow-xs"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setActiveIndex((i) => (i === displayImages.length - 1 ? 0 : i + 1))}
              className="absolute right-3 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-white border border-slate-200 text-slate-700 flex items-center justify-center hover:bg-slate-50 transition-colors shadow-xs"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {/* Thumbnail Bar */}
      {displayImages.length > 1 && (
        <div className="flex items-center gap-3 overflow-x-auto pb-2">
          {displayImages.map((img, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 p-2 bg-white transition-all ${
                activeIndex === idx
                  ? "border-emerald-500 shadow-xs scale-105"
                  : "border-slate-200 opacity-60 hover:opacity-100 hover:border-slate-300"
              }`}
            >
              <img src={img} alt={`${productName} thumbnail ${idx + 1}`} className="h-full w-full object-contain mix-blend-multiply" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

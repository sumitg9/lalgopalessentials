"use client";

import * as React from "react";
import { Tag, Copy, Check, Sparkles, Clock } from "lucide-react";
import { CustomerOfferDto } from "@/types/portal.types";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface AvailableCouponsGridProps {
  offers: CustomerOfferDto[];
}

export function AvailableCouponsGrid({ offers }: AvailableCouponsGridProps) {
  const [copiedCode, setCopiedCode] = React.useState<string | null>(null);

  const handleCopy = (code?: string) => {
    if (!code) return;
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => {
      setCopiedCode(null);
    }, 2000);
  };

  if (!offers || offers.length === 0) return null;

  return (
    <div className="space-y-4" id="coupons">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Tag className="h-5 w-5 text-emerald-600" />
          <span>Available Coupons & Store Offers</span>
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {offers.map((offer) => {
          const isCopied = copiedCode === offer.code;

          return (
            <Card
              key={offer.id}
              className="border-dashed border-emerald-300 bg-white text-slate-900 shadow-xs hover:border-emerald-500 transition-all flex flex-col justify-between"
            >
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 block">
                      {offer.isCoupon ? "Coupon Code" : "Special Offer"}
                    </span>
                    <h3 className="text-base font-extrabold text-slate-900 mt-0.5">{offer.title}</h3>
                  </div>
                  <div className="h-7 w-7 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 border border-emerald-100">
                    <Sparkles className="h-3.5 w-3.5" />
                  </div>
                </div>

                <p className="text-xs text-slate-600 line-clamp-2">{offer.description}</p>

                {offer.code && (
                  <div className="flex items-center justify-between bg-slate-50 p-2 rounded-lg border border-slate-200">
                    <span className="font-mono font-bold text-xs text-emerald-700 tracking-wider">
                      {offer.code}
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleCopy(offer.code)}
                      className="h-6 px-2 text-[11px] text-slate-700 hover:text-emerald-700 hover:bg-emerald-50 gap-1"
                    >
                      {isCopied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                      <span>{isCopied ? "Copied!" : "Copy"}</span>
                    </Button>
                  </div>
                )}

                <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-100">
                  <span>Min. Order: ₹{offer.minPurchase}</span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    <span>Valid till {new Date(offer.validTill).toLocaleDateString()}</span>
                  </span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

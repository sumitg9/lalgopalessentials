"use client";

import * as React from "react";
import Link from "next/link";
import {
  Tag,
  Copy,
  Check,
  Percent,
  Clock,
  Sparkles,
  ShoppingBag,
  Layers,
  Loader2,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  Gift,
} from "lucide-react";
import {
  getCustomerCouponsAction,
  getCustomerCombosAndOffersAction,
} from "@/modules/portal/actions/customer-promotions.actions";
import {
  CustomerCouponCardDto,
  CustomerComboOfferDto,
} from "@/modules/portal/services/customer-promotions.service";
import { CustomerOfferDto } from "@/types/portal.types";
import { Button } from "@/components/ui/button";

export default function CustomerCouponsPage() {
  const [activeTab, setActiveTab] = React.useState<"COUPONS" | "COMBOS">("COUPONS");
  const [coupons, setCoupons] = React.useState<CustomerCouponCardDto[]>([]);
  const [combos, setCombos] = React.useState<CustomerComboOfferDto[]>([]);
  const [specialOffers, setSpecialOffers] = React.useState<CustomerOfferDto[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [copiedCode, setCopiedCode] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [couponRes, offerRes] = await Promise.all([
        getCustomerCouponsAction(),
        getCustomerCombosAndOffersAction(),
      ]);

      if (couponRes.success && couponRes.data) {
        setCoupons(couponRes.data);
      }
      if (offerRes.success && offerRes.data) {
        setCombos(offerRes.data.combos);
        setSpecialOffers(offerRes.data.specialOffers);
      }
    } catch (_err) {
      setError("Network error while loading promotions and coupons");
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  if (isLoading) {
    return (
      <div className="p-20 text-center text-slate-900">
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-emerald-600 mb-3" />
        <p className="text-xs font-semibold text-slate-500">Loading coupons and active offers...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Coupons & Special Offers
          </h1>
          <p className="text-xs text-slate-500">
            Exclusive promo codes, combo deals, and store discounts for your Siliguri essentials shopping.
          </p>
        </div>

        <Link href="/shop">
          <Button variant="emerald" className="rounded-xl text-xs font-bold gap-1.5 shadow-xs text-white">
            <ShoppingBag className="h-3.5 w-3.5" /> Start Shopping
          </Button>
        </Link>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-slate-200 gap-6 text-xs font-bold">
        <button
          type="button"
          onClick={() => setActiveTab("COUPONS")}
          className={`pb-3 flex items-center gap-2 transition-colors relative ${
            activeTab === "COUPONS" ? "text-emerald-700" : "text-slate-500 hover:text-slate-900"
          }`}
        >
          <Tag className="h-4 w-4" />
          <span>Available Coupons ({coupons.length})</span>
          {activeTab === "COUPONS" && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-600 rounded-full" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("COMBOS")}
          className={`pb-3 flex items-center gap-2 transition-colors relative ${
            activeTab === "COMBOS" ? "text-cyan-700" : "text-slate-500 hover:text-slate-900"
          }`}
        >
          <Layers className="h-4 w-4" />
          <span>Combos & Store Deals ({combos.length + specialOffers.length})</span>
          {activeTab === "COMBOS" && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-cyan-600 rounded-full" />
          )}
        </button>
      </div>

      {/* Tab Content: Coupons */}
      {activeTab === "COUPONS" && (
        <div className="space-y-4">
          {coupons.length === 0 ? (
            <div className="p-12 text-center rounded-3xl border border-slate-200 bg-white text-slate-900 space-y-3 shadow-xs">
              <Gift className="mx-auto h-12 w-12 text-slate-400" />
              <h3 className="text-base font-bold text-slate-900">No Coupons Available</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Check back soon for festive and seasonal promotional promo codes!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {coupons.map((coupon) => {
                const isCopied = copiedCode === coupon.code;

                return (
                  <div
                    key={coupon.id}
                    className={`rounded-3xl border p-5 text-slate-900 flex flex-col justify-between transition-all relative overflow-hidden shadow-xs ${
                      coupon.isEligible
                        ? "border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-white hover:border-emerald-300"
                        : "border-slate-200 bg-slate-50 opacity-70"
                    }`}
                  >
                    <div className="space-y-3">
                      {/* Top Row: Discount Badge & Status */}
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold px-3 py-1 rounded-xl bg-emerald-100 text-emerald-800 border border-emerald-200">
                          {coupon.discountDisplay}
                        </span>

                        {coupon.isEligible ? (
                          <span className="text-[10px] font-bold text-emerald-700 flex items-center gap-1">
                            <Check className="h-3 w-3" /> Eligible
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-amber-700 flex items-center gap-1">
                            <Clock className="h-3 w-3" /> {coupon.ineligibilityReason}
                          </span>
                        )}
                      </div>

                      {/* Coupon Code Box */}
                      <div className="flex items-center justify-between p-3 rounded-2xl bg-white border border-dashed border-slate-300 shadow-xs">
                        <span className="font-mono font-black text-sm tracking-wider text-slate-900">
                          {coupon.code}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyCode(coupon.code)}
                          className="text-xs text-slate-600 hover:text-emerald-700 font-bold flex items-center gap-1 p-1 rounded-lg hover:bg-slate-100 transition-colors"
                        >
                          {isCopied ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                              <span className="text-emerald-700 text-[11px]">Copied!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              <span className="text-[11px]">Copy</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Description & Rules */}
                      <div className="space-y-1 text-xs">
                        <p className="font-bold text-slate-900">{coupon.title}</p>
                        <p className="text-[11px] text-slate-500 leading-relaxed">
                          {coupon.description}
                        </p>
                      </div>
                    </div>

                    {/* Footer Info & Apply CTA */}
                    <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                      <div className="text-[10px] text-slate-400 font-mono">
                        Valid till:{" "}
                        {new Date(coupon.validTill).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </div>

                      <Link href="/cart">
                        <Button
                          type="button"
                          variant="emerald"
                          size="sm"
                          className="h-8 rounded-xl text-[11px] font-bold px-3 gap-1 shadow-xs text-white"
                        >
                          <span>Use in Cart</span>
                          <ArrowRight className="h-3 w-3" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab Content: Combos & Store Offers */}
      {activeTab === "COMBOS" && (
        <div className="space-y-6">
          {/* Combo Bundles */}
          {combos.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Layers className="h-4 w-4 text-cyan-600" />
                <span>Special Combo Bundles</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {combos.map((combo) => (
                  <div
                    key={combo.id}
                    className="rounded-3xl border border-cyan-200 bg-gradient-to-br from-cyan-50 via-white to-white p-5 text-slate-900 shadow-xs space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="font-extrabold text-sm text-cyan-800">{combo.name}</h4>
                      <span className="text-base font-black text-emerald-700">
                        ₹{combo.comboPrice.toFixed(2)}
                      </span>
                    </div>

                    <div className="rounded-2xl bg-white p-3 border border-slate-200 text-xs space-y-1.5 shadow-xs">
                      <span className="text-[10px] uppercase font-bold text-slate-500 block tracking-wider">
                        Included Products:
                      </span>
                      {combo.items.map((i, idx) => (
                        <div key={idx} className="flex justify-between text-slate-700">
                          <span>• {i.productName}</span>
                          <span className="text-slate-400">Qty: {i.quantity}</span>
                        </div>
                      ))}
                    </div>

                    <p className="text-[11px] text-slate-500">
                      Add all bundled items to your cart to trigger instant combo bundle pricing.
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Featured Store Offers */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-600" />
              <span>Store Promotions & Perks</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {specialOffers.map((offer) => (
                <div
                  key={offer.id}
                  className="rounded-3xl border border-slate-200 bg-white p-5 text-slate-900 shadow-xs space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-sm text-slate-900">{offer.title}</h4>
                    <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200">
                      Active
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">{offer.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

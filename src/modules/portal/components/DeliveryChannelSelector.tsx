"use client";

import * as React from "react";
import { Truck, Store, MapPin, CheckCircle2 } from "lucide-react";
import { OrderChannel } from "@/types/prisma-enums";

interface DeliveryChannelSelectorProps {
  channel: OrderChannel;
  onChange: (channel: OrderChannel) => void;
}

export function DeliveryChannelSelector({ channel, onChange }: DeliveryChannelSelectorProps) {
  return (
    <div className="space-y-3 rounded-2xl bg-white border border-slate-200 p-5 text-slate-900 shadow-xs">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Truck className="h-4 w-4 text-emerald-600" />
          <span>Fulfillment Method</span>
        </h3>
        <span className="text-[11px] text-slate-500 font-medium">Select preferred delivery option</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        {/* Home Delivery Option */}
        <button
          type="button"
          onClick={() => onChange("ONLINE_DELIVERY")}
          className={`flex items-start gap-3 p-4 rounded-xl border text-left transition-all relative ${
            channel === "ONLINE_DELIVERY"
              ? "bg-emerald-50/80 border-emerald-500 shadow-xs"
              : "bg-slate-50 border-slate-200 hover:border-slate-300 opacity-80 hover:opacity-100"
          }`}
        >
          <div className="p-2 rounded-lg bg-white border border-slate-200 text-emerald-600 shrink-0 shadow-xs">
            <Truck className="h-5 w-5" />
          </div>
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-900">Doorstep Delivery</span>
              {channel === "ONLINE_DELIVERY" && (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              )}
            </div>
            <p className="text-[11px] text-slate-500">Direct to your address in Siliguri</p>
            <p className="text-[10px] text-emerald-700 font-bold mt-1">FREE on orders above ₹500 (else ₹40)</p>
          </div>
        </button>

        {/* Store Pickup Option */}
        <button
          type="button"
          onClick={() => onChange("ONLINE_PICKUP")}
          className={`flex items-start gap-3 p-4 rounded-xl border text-left transition-all relative ${
            channel === "ONLINE_PICKUP"
              ? "bg-emerald-50/80 border-emerald-500 shadow-xs"
              : "bg-slate-50 border-slate-200 hover:border-slate-300 opacity-80 hover:opacity-100"
          }`}
        >
          <div className="p-2 rounded-lg bg-white border border-slate-200 text-emerald-600 shrink-0 shadow-xs">
            <Store className="h-5 w-5" />
          </div>
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-900">In-Store Pickup</span>
              {channel === "ONLINE_PICKUP" && (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              )}
            </div>
            <p className="text-[11px] text-slate-500">South Deshbandhu Para, Siliguri</p>
            <p className="text-[10px] text-emerald-700 font-bold mt-1">Ready in 30 mins • Always FREE</p>
          </div>
        </button>
      </div>
    </div>
  );
}

"use client";

import * as React from "react";
import { CreditCard, Banknote, QrCode, Building, CheckCircle2, ShieldCheck } from "lucide-react";
import { PaymentMethod, OrderChannel } from "@/types/prisma-enums";

interface PaymentMethodSelectorProps {
  paymentMethod: PaymentMethod;
  onChange: (method: PaymentMethod) => void;
  channel: OrderChannel;
}

export function PaymentMethodSelector({
  paymentMethod,
  onChange,
  channel,
}: PaymentMethodSelectorProps) {
  const isPickup = channel === "ONLINE_PICKUP";

  const methods: { id: PaymentMethod; label: string; desc: string; icon: any }[] = [
    {
      id: "CASH",
      label: isPickup ? "Pay at Store Counter" : "Cash on Delivery (COD)",
      desc: isPickup ? "Pay cash or scan UPI when picking up" : "Pay cash upon doorstep delivery in Siliguri",
      icon: Banknote,
    },
    {
      id: "UPI",
      label: "Instant UPI Payment",
      desc: "Google Pay, PhonePe, Paytm or any BHIM UPI app",
      icon: QrCode,
    },
    {
      id: "CARD",
      label: "Debit / Credit Card",
      desc: "Visa, MasterCard, RuPay cards accepted",
      icon: CreditCard,
    },
    {
      id: "NET_BANKING",
      label: "Net Banking",
      desc: "All major Indian scheduled banks",
      icon: Building,
    },
  ];

  return (
    <div className="space-y-3 rounded-2xl bg-white border border-slate-200 p-5 text-slate-900 shadow-xs">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <CreditCard className="h-4 w-4 text-emerald-600" />
          <span>Payment Method</span>
        </h3>
        <span className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
          <ShieldCheck className="h-3.5 w-3.5" /> 100% Secure Checkout
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        {methods.map((m) => {
          const isSelected = paymentMethod === m.id;
          const Icon = m.icon;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onChange(m.id)}
              className={`flex items-start gap-3 p-3.5 rounded-xl border text-left transition-all ${
                isSelected
                  ? "bg-emerald-50/80 border-emerald-500 shadow-xs"
                  : "bg-slate-50 border-slate-200 hover:border-slate-300 opacity-80 hover:opacity-100"
              }`}
            >
              <div className="p-2 rounded-lg bg-white border border-slate-200 text-emerald-600 shrink-0 shadow-xs">
                <Icon className="h-4 w-4" />
              </div>
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-900">{m.label}</span>
                  {isSelected && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />}
                </div>
                <p className="text-[11px] text-slate-500 leading-snug">{m.desc}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

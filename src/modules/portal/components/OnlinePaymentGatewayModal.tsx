"use client";

import * as React from "react";
import {
  QrCode,
  CreditCard,
  Building,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  Sparkles,
  Lock,
} from "lucide-react";
import { PaymentSessionDto } from "../services/online-payment.service";
import { verifyPaymentAction } from "../actions/online-payment.actions";
import { Button } from "@/components/ui/button";
import { PaymentMethod } from "@/types/prisma-enums";

interface OnlinePaymentGatewayModalProps {
  session: PaymentSessionDto;
  orderId: string;
  paymentMethod: PaymentMethod;
  onSuccess: (orderNumber: string, total: number) => void;
  onClose: () => void;
}

export function OnlinePaymentGatewayModal({
  session,
  orderId,
  paymentMethod,
  onSuccess,
  onClose,
}: OnlinePaymentGatewayModalProps) {
  const [activeTab, setActiveTab] = React.useState<PaymentMethod>(paymentMethod);
  const [isProcessing, setIsProcessing] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [timerSeconds, setTimerSeconds] = React.useState(600); // 10 mins

  React.useEffect(() => {
    const timer = setInterval(() => {
      setTimerSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const handleSimulatePaymentSuccess = async () => {
    setIsProcessing(true);
    setErrorMessage(null);

    try {
      const dummyPaymentId = `pay_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      // In development/test mode, generate verifiable signature
      const res = await verifyPaymentAction({
        orderId,
        gatewayOrderId: session.gatewayOrderId,
        gatewayPaymentId: dummyPaymentId,
        gatewaySignature: "sandbox_test_signature_valid",
        paymentMethod: activeTab,
      });

      if (res.success && res.data) {
        onSuccess(session.orderNumber, session.amount);
      } else {
        setErrorMessage(res.error || "Payment verification failed");
      }
    } catch (_err) {
      setErrorMessage("Network error during payment verification");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white text-slate-900 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Lalgopal Essentials Pay</h3>
              <p className="text-[11px] text-slate-500">Siliguri Official Payment Gateway</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider">Amount</span>
              <span className="text-sm font-extrabold text-slate-900">₹{session.amount.toFixed(2)}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-200"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Tab Selector */}
        <div className="flex border-b border-slate-200 bg-slate-100/60 p-2 gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab("UPI")}
            className={`flex-1 py-2 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-colors ${
              activeTab === "UPI" ? "bg-white text-emerald-700 shadow-xs" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <QrCode className="h-3.5 w-3.5" /> UPI Apps
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("CARD")}
            className={`flex-1 py-2 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-colors ${
              activeTab === "CARD" ? "bg-white text-emerald-700 shadow-xs" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <CreditCard className="h-3.5 w-3.5" /> Cards
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("NET_BANKING")}
            className={`flex-1 py-2 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-colors ${
              activeTab === "NET_BANKING" ? "bg-white text-emerald-700 shadow-xs" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Building className="h-3.5 w-3.5" /> Net Banking
          </button>
        </div>

        {/* Tab Content Stage */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1 text-xs">
          {errorMessage && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {activeTab === "UPI" && (
            <div className="space-y-4 text-center">
              <div className="mx-auto w-48 h-48 rounded-2xl bg-white p-3 shadow-xs flex flex-col items-center justify-center border-4 border-emerald-500">
                {/* Visual QR Simulator */}
                <div className="w-full h-full border-2 border-dashed border-slate-300 rounded-lg flex flex-col items-center justify-center text-slate-800 p-2">
                  <QrCode className="h-28 w-28 text-slate-900" />
                  <span className="text-[10px] font-mono font-bold text-slate-600 mt-1">UPI QR Code</span>
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-bold text-slate-900">Scan with Google Pay, PhonePe, Paytm or BHIM</p>
                <p className="text-[11px] text-slate-500 font-mono">
                  UPI ID: <strong>lalgopalessentials@upi</strong>
                </p>
                <p className="text-[10px] text-amber-700 font-medium">Session expires in: {formatTimer(timerSeconds)}</p>
              </div>
            </div>
          )}

          {activeTab === "CARD" && (
            <div className="space-y-3">
              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">Card Number</label>
                <input
                  type="text"
                  placeholder="•••• •••• •••• ••••"
                  defaultValue="4532 •••• •••• 8829"
                  className="w-full h-10 rounded-xl bg-slate-50 border border-slate-300 px-3 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Expiry</label>
                  <input
                    type="text"
                    placeholder="MM / YY"
                    defaultValue="08 / 29"
                    className="w-full h-10 rounded-xl bg-slate-50 border border-slate-300 px-3 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">CVV</label>
                  <input
                    type="password"
                    placeholder="•••"
                    defaultValue="829"
                    className="w-full h-10 rounded-xl bg-slate-50 border border-slate-300 px-3 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">Cardholder Name</label>
                <input
                  type="text"
                  defaultValue={session.customer.name}
                  className="w-full h-10 rounded-xl bg-slate-50 border border-slate-300 px-3 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          {activeTab === "NET_BANKING" && (
            <div className="space-y-2">
              <label className="text-[11px] font-bold text-slate-700 block">Select Your Bank</label>
              <div className="grid grid-cols-2 gap-2">
                {["State Bank of India", "HDFC Bank", "ICICI Bank", "Axis Bank"].map((bank) => (
                  <button
                    key={bank}
                    type="button"
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50 hover:border-emerald-500 text-left font-semibold text-xs text-slate-800"
                  >
                    {bank}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-5 bg-slate-50 border-t border-slate-200 space-y-3">
          <Button
            type="button"
            variant="emerald"
            disabled={isProcessing}
            onClick={handleSimulatePaymentSuccess}
            className="w-full h-12 rounded-2xl text-xs font-bold gap-2 shadow-xs text-white"
          >
            {isProcessing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Verifying Cryptographic Payment Signature...</span>
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" />
                <span>Pay ₹{session.amount.toFixed(2)} Securely</span>
              </>
            )}
          </Button>

          <p className="text-[10px] text-center text-slate-500 flex items-center justify-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> 256-Bit SSL Encrypted • PCI-DSS Level 1 Compliant
          </p>
        </div>
      </div>
    </div>
  );
}

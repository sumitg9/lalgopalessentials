"use client";

import * as React from "react";
import { CheckCircle2, Clock, Package, Truck, Store, XCircle, Sparkles } from "lucide-react";
import { OrderTimelineStep } from "../services/portal-order.service";

interface OrderTrackingTimelineProps {
  timeline: OrderTimelineStep[];
  channel: "ONLINE_DELIVERY" | "ONLINE_PICKUP" | string;
}

export function OrderTrackingTimeline({ timeline, channel }: OrderTrackingTimelineProps) {
  const isCancelled = timeline.some((t) => t.status === "CANCELLED");

  if (isCancelled) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-slate-900 flex items-start gap-4 shadow-xs">
        <div className="h-10 w-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
          <XCircle className="h-6 w-6" />
        </div>
        <div className="space-y-1">
          <h4 className="text-sm font-bold text-rose-800">This Order Was Cancelled</h4>
          <p className="text-xs text-slate-600">
            {timeline[0]?.description || "The order has been cancelled and any inventory reservations have been released."}
          </p>
          {timeline[0]?.timestamp && (
            <p className="text-[11px] text-slate-500 font-mono">
              Cancelled on: {new Date(timeline[0].timestamp).toLocaleString("en-IN")}
            </p>
          )}
        </div>
      </div>
    );
  }

  const getStepIcon = (status: string, isPickup: boolean) => {
    switch (status) {
      case "PENDING":
        return <Clock className="h-4 w-4" />;
      case "CONFIRMED":
        return <CheckCircle2 className="h-4 w-4" />;
      case "PROCESSING":
        return <Package className="h-4 w-4" />;
      case "READY_FOR_PICKUP":
        return <Store className="h-4 w-4" />;
      case "OUT_FOR_DELIVERY":
        return <Truck className="h-4 w-4" />;
      case "COMPLETED":
        return <Sparkles className="h-4 w-4" />;
      default:
        return <CheckCircle2 className="h-4 w-4" />;
    }
  };

  const isPickup = channel === "ONLINE_PICKUP";

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-xs space-y-6">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-sm font-bold tracking-tight text-slate-900">Live Order Tracking</h3>
          <p className="text-[11px] text-slate-500">
            {isPickup ? "Siliguri Store Pickup (South Deshbandhu Para)" : "Doorstep Express Delivery in Siliguri"}
          </p>
        </div>
        <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200">
          Live Status
        </span>
      </div>

      {/* Horizontal / Vertical Timeline Stepper */}
      <div className="relative pl-6 sm:pl-8 space-y-6 before:absolute before:left-3 sm:before:left-4 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-200">
        {timeline.map((step, idx) => {
          const isCompleted = step.isCompleted;
          const isCurrent = step.isCurrent;

          let badgeStyle = "border-slate-300 bg-slate-100 text-slate-400";
          if (isCurrent) {
            badgeStyle = "border-emerald-600 bg-emerald-600 text-white shadow-md animate-pulse";
          } else if (isCompleted) {
            badgeStyle = "border-emerald-500 bg-emerald-100 text-emerald-800";
          }

          return (
            <div key={step.status} className="relative flex items-start gap-4">
              {/* Step Node Icon */}
              <div
                className={`absolute -left-6 sm:-left-8 top-0.5 h-6 w-6 sm:h-7 sm:w-7 rounded-full border-2 flex items-center justify-center transition-colors ${badgeStyle}`}
              >
                {getStepIcon(step.status, isPickup)}
              </div>

              {/* Step Info */}
              <div className="flex-1 space-y-0.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`text-xs font-bold ${
                      isCurrent ? "text-emerald-700 font-extrabold" : isCompleted ? "text-slate-900" : "text-slate-400"
                    }`}
                  >
                    {step.label}
                  </span>
                  {step.timestamp && (
                    <span className="text-[10px] text-slate-400 font-mono">
                      {new Date(step.timestamp).toLocaleString("en-IN", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">{step.description}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

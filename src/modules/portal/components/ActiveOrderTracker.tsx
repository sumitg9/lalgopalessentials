"use client";

import * as React from "react";
import { Package, Truck, CheckCircle2, Clock, MapPin, ChevronRight, AlertCircle } from "lucide-react";
import { RecentOrderSummary } from "@/types/portal.types";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

interface ActiveOrderTrackerProps {
  activeOrders: RecentOrderSummary[];
}

const MILESTONES = [
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "PROCESSING", label: "Processing" },
  { key: "PACKED", label: "Packed" },
  { key: "OUT_FOR_DELIVERY", label: "Out for Delivery" },
  { key: "DELIVERED", label: "Delivered" },
];

function getMilestoneIndex(status: string): number {
  switch (status) {
    case "PENDING":
    case "CONFIRMED":
      return 0;
    case "PROCESSING":
      return 1;
    case "PACKED":
    case "READY_FOR_PICKUP":
      return 2;
    case "OUT_FOR_DELIVERY":
      return 3;
    case "DELIVERED":
    case "COMPLETED":
      return 4;
    default:
      return 0;
  }
}

export function ActiveOrderTracker({ activeOrders }: ActiveOrderTrackerProps) {
  if (!activeOrders || activeOrders.length === 0) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Truck className="h-5 w-5 text-emerald-600 animate-pulse" />
          <span>Active Order Tracking</span>
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            {activeOrders.length} in-transit
          </span>
        </h2>
      </div>

      <div className="space-y-4">
        {activeOrders.map((order) => {
          const currentIndex = getMilestoneIndex(order.status);
          const latestNote = order.statusTimeline[order.statusTimeline.length - 1]?.notes;

          return (
            <Card key={order.id} className="border-slate-200 bg-white text-slate-900 shadow-xs overflow-hidden">
              <CardHeader className="bg-slate-50 border-b border-slate-200 py-3.5 px-4 sm:px-6 flex flex-row items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold border border-emerald-100">
                    <Package className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-sm text-emerald-700">#{order.orderNumber}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {order.status.replace(/_/g, " ")}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      Placed on {new Date(order.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-xs text-slate-500 block">Total Amount</span>
                  <span className="text-base font-extrabold text-slate-900">₹{order.total.toFixed(2)}</span>
                </div>
              </CardHeader>

              <CardContent className="p-4 sm:p-6 space-y-5">
                {/* Step Progress Bar */}
                <div className="relative pt-2 pb-1">
                  <div className="flex items-center justify-between relative z-10">
                    {MILESTONES.map((m, idx) => {
                      const isCompleted = idx <= currentIndex;
                      const isCurrent = idx === currentIndex;

                      return (
                        <div key={m.key} className="flex flex-col items-center text-center flex-1">
                          <div
                            className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold transition-all shadow-xs ${
                              isCompleted
                                ? "bg-emerald-600 text-white shadow-emerald-500/20"
                                : "bg-slate-100 text-slate-400 border border-slate-200"
                            } ${isCurrent ? "ring-4 ring-emerald-500/20 scale-110" : ""}`}
                          >
                            {isCompleted ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                          </div>
                          <span
                            className={`text-[10px] sm:text-xs font-semibold mt-2 ${
                              isCompleted ? "text-emerald-700 font-bold" : "text-slate-400"
                            }`}
                          >
                            {m.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Connecting Progress Track */}
                  <div className="absolute top-[19px] left-[10%] right-[10%] h-[3px] bg-slate-200 -z-0">
                    <div
                      className="h-full bg-emerald-600 transition-all duration-500"
                      style={{
                        width: `${(currentIndex / (MILESTONES.length - 1)) * 100}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Latest Status Timeline Note & Address */}
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2 text-xs">
                  {latestNote && (
                    <div className="flex items-start gap-2 text-emerald-800 font-medium">
                      <Clock className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
                      <span>{latestNote}</span>
                    </div>
                  )}
                  {order.deliveryAddressSummary && (
                    <div className="flex items-start gap-2 text-slate-600 pt-1 border-t border-slate-200">
                      <MapPin className="h-4 w-4 shrink-0 text-slate-400 mt-0.5" />
                      <span>Delivery Destination: <strong className="text-slate-900">{order.deliveryAddressSummary}</strong></span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

"use client";

import * as React from "react";
import Link from "next/link";
import { Package, RotateCw, ShoppingBag, CheckCircle2, Clock, Eye, AlertCircle, ArrowRight, Loader2 } from "lucide-react";
import { RecentOrderSummary } from "@/types/portal.types";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { quickReorderAction } from "../actions/customer-dashboard.actions";

interface RecentOrdersListProps {
  orders: RecentOrderSummary[];
}

export function RecentOrdersList({ orders }: RecentOrdersListProps) {
  const [reorderingId, setReorderingId] = React.useState<string | null>(null);
  const [toastMessage, setToastMessage] = React.useState<{ type: "success" | "error"; text: string } | null>(null);

  const handleReorder = async (orderId: string) => {
    setReorderingId(orderId);
    setToastMessage(null);

    try {
      const res = await quickReorderAction(orderId);
      if (res.success) {
        setToastMessage({
          type: "success",
          text: `Added ${res.data?.reorderedCount || 0} item(s) to your cart!`,
        });
      } else {
        setToastMessage({ type: "error", text: res.error || "Failed to reorder items" });
      }
    } catch (_err) {
      setToastMessage({ type: "error", text: "An error occurred while reordering" });
    } finally {
      setReorderingId(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "DELIVERED":
      case "COMPLETED":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">COMPLETED</span>;
      case "CANCELLED":
      case "VOIDED":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">CANCELLED</span>;
      case "RETURNED":
      case "REFUNDED":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">REFUNDED</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">{status.replace(/_/g, " ")}</span>;
    }
  };

  return (
    <div className="space-y-4" id="orders">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Package className="h-5 w-5 text-emerald-600" />
          <span>Recent Orders</span>
        </h2>
        {orders.length > 0 && (
          <Link href="/shop" className="text-xs text-emerald-600 hover:text-emerald-700 font-semibold flex items-center gap-1">
            Shop More <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      {toastMessage && (
        <div
          className={`flex items-center gap-2 rounded-xl p-3 text-xs border animate-in fade-in-0 ${
            toastMessage.type === "success"
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-rose-50 text-rose-800 border-rose-200"
          }`}
        >
          {toastMessage.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          )}
          <span>{toastMessage.text}</span>
        </div>
      )}

      {orders.length === 0 ? (
        <Card className="border-slate-200 bg-white p-8 text-center text-slate-900 shadow-xs">
          <Package className="mx-auto h-12 w-12 text-slate-400 mb-3" />
          <h3 className="text-base font-semibold text-slate-800">No Past Orders Found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            You haven&apos;t placed any orders with us yet. Browse our store catalog to make your first purchase!
          </p>
          <Link href="/shop" className="inline-block mt-4">
            <Button variant="emerald" size="sm" className="gap-2 font-bold text-xs shadow-xs text-white">
              <ShoppingBag className="h-4 w-4" /> Explore Catalog
            </Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const isReordering = reorderingId === order.id;

            return (
              <Card
                key={order.id}
                className="border-slate-200 bg-white text-slate-900 shadow-xs hover:border-slate-300 transition-all overflow-hidden"
              >
                <div className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  {/* Left: Order Info & Items */}
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-sm text-slate-900">
                        #{order.orderNumber}
                      </span>
                      {getStatusBadge(order.status)}
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {order.channel.replace(/_/g, " ")}
                      </span>
                    </div>

                    <p className="text-xs text-slate-500">
                      Ordered on {new Date(order.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}
                    </p>

                    {/* Items Preview Chips */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {order.items.slice(0, 3).map((item, idx) => (
                        <span
                          key={idx}
                          className="text-[11px] bg-slate-50 text-slate-700 px-2 py-0.5 rounded border border-slate-200"
                        >
                          {item.quantity}x {item.productName}
                        </span>
                      ))}
                      {order.items.length > 3 && (
                        <span className="text-[11px] text-slate-500 font-semibold px-1">
                          +{order.items.length - 3} more
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Right: Total & Action Buttons */}
                  <div className="flex items-center justify-between md:justify-end gap-4 pt-2 md:pt-0 border-t md:border-0 border-slate-100">
                    <div className="text-left md:text-right">
                      <span className="text-[10px] text-slate-500 block uppercase font-bold tracking-wider">Order Total</span>
                      <span className="text-lg font-extrabold text-slate-900">₹{order.total.toFixed(2)}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="emerald"
                        size="sm"
                        onClick={() => handleReorder(order.id)}
                        disabled={isReordering}
                        className="h-9 px-3.5 text-xs font-bold gap-1.5 shadow-xs text-white"
                      >
                        {isReordering ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <RotateCw className="h-3.5 w-3.5" />
                        )}
                        <span>Quick Reorder</span>
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

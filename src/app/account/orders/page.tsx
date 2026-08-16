"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Package,
  Clock,
  CheckCircle2,
  XCircle,
  Truck,
  RotateCcw,
  Search,
  ArrowRight,
  Loader2,
  AlertCircle,
  ShoppingBag,
  ExternalLink,
} from "lucide-react";
import { getCustomerOrdersAction, reorderAction } from "@/modules/portal/actions/portal-order.actions";
import { PortalOrderListItemDto } from "@/modules/portal/services/portal-order.service";
import { Button } from "@/components/ui/button";

const STATUS_FILTERS = [
  { key: "ALL", label: "All Orders" },
  { key: "PENDING", label: "Pending" },
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "PROCESSING", label: "Processing" },
  { key: "DELIVERED", label: "Delivered" },
  { key: "CANCELLED", label: "Cancelled" },
];

export default function CustomerOrdersPage() {
  const router = useRouter();
  const [activeFilter, setActiveFilter] = React.useState("ALL");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [orders, setOrders] = React.useState<PortalOrderListItemDto[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [reorderingOrderId, setReorderingOrderId] = React.useState<string | null>(null);
  const [reorderSuccessMsg, setReorderSuccessMsg] = React.useState<string | null>(null);

  const loadOrders = React.useCallback(async (filter: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await getCustomerOrdersAction(filter);
      if (res.success && res.data) {
        setOrders(res.data);
      } else {
        setError(res.error || "Failed to load orders");
      }
    } catch (_err) {
      setError("Network error while loading order history");
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadOrders(activeFilter);
  }, [activeFilter, loadOrders]);

  const handleReorder = async (orderId: string) => {
    setReorderingOrderId(orderId);
    setReorderSuccessMsg(null);
    setError(null);

    try {
      const res = await reorderAction(orderId);
      if (res.success && res.data) {
        setReorderSuccessMsg(`Added ${res.data.addedCount} items to your shopping cart.`);
        if (res.data.skippedCount > 0) {
          setError(`Note: ${res.data.skippedCount} items were unavailable or out of stock.`);
        }
        setTimeout(() => {
          router.push("/cart");
        }, 1200);
      } else {
        setError(res.error || "Failed to reorder items");
      }
    } catch (_err) {
      setError("Failed to process reorder");
    } finally {
      setReorderingOrderId(null);
    }
  };

  const filteredOrders = orders.filter((order) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      order.orderNumber.toLowerCase().includes(q) ||
      order.firstItemName.toLowerCase().includes(q)
    );
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "COMPLETED":
      case "DELIVERED":
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="h-3 w-3" /> Delivered
          </span>
        );
      case "CONFIRMED":
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-cyan-50 px-2 py-0.5 text-[11px] font-bold text-cyan-800 border border-cyan-200">
            <CheckCircle2 className="h-3 w-3" /> Confirmed
          </span>
        );
      case "PROCESSING":
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-800 border border-blue-200">
            <Package className="h-3 w-3" /> Processing
          </span>
        );
      case "CANCELLED":
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-700 border border-rose-200">
            <XCircle className="h-3 w-3" /> Cancelled
          </span>
        );
      case "PENDING":
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800 border border-amber-200">
            <Clock className="h-3 w-3" /> Pending
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            My Order History
          </h1>
          <p className="text-xs text-slate-500">
            Track deliveries, view itemized receipts, and easily reorder your favorite essentials.
          </p>
        </div>

        <Link href="/shop">
          <Button variant="emerald" className="rounded-xl text-xs font-bold gap-1.5 shadow-xs text-white">
            <ShoppingBag className="h-3.5 w-3.5" /> Continue Shopping
          </Button>
        </Link>
      </div>

      {/* Filter Chips & Search Bar */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        {/* Status Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter.key}
              type="button"
              onClick={() => setActiveFilter(filter.key)}
              className={`px-3.5 py-1.5 rounded-xl font-bold whitespace-nowrap transition-colors ${
                activeFilter === filter.key
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "bg-white text-slate-600 border border-slate-200 hover:text-slate-900"
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>

        {/* Search Bar */}
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by order # or item..."
            className="w-full h-9 pl-9 pr-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none shadow-xs"
          />
        </div>
      </div>

      {/* Notifications / Alerts */}
      {reorderSuccessMsg && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs animate-in fade-in">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{reorderSuccessMsg} Redirecting to cart...</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs animate-in fade-in">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Loading Skeleton */}
      {isLoading ? (
        <div className="p-16 text-center text-slate-900">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-emerald-600 mb-3" />
          <p className="text-xs text-slate-500">Loading your order history...</p>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="p-12 text-center rounded-3xl border border-slate-200 bg-white text-slate-900 space-y-3 shadow-xs">
          <Package className="mx-auto h-12 w-12 text-slate-400" />
          <h3 className="text-base font-bold text-slate-900">No Orders Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {searchQuery
              ? `No orders matching "${searchQuery}" in ${activeFilter.toLowerCase()} status.`
              : `You don't have any ${activeFilter !== "ALL" ? activeFilter.toLowerCase() : ""} orders yet.`}
          </p>
          <Link href="/shop" className="inline-block pt-2">
            <Button variant="emerald" className="rounded-xl text-xs font-bold px-6 text-white shadow-xs">
              Start Shopping
            </Button>
          </Link>
        </div>
      ) : (
        /* Orders List Cards */
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const isReordering = reorderingOrderId === order.id;
            const isPickup = order.channel === "ONLINE_PICKUP";

            return (
              <div
                key={order.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 hover:border-slate-300 transition-all space-y-4 shadow-xs"
              >
                {/* Header Row */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 text-xs">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono font-extrabold text-emerald-700 text-sm">
                      #{order.orderNumber}
                    </span>
                    <span className="text-slate-300">•</span>
                    <span className="text-slate-500">
                      {new Date(order.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                    <span className="text-slate-300">•</span>
                    <span className="text-slate-700 font-semibold">
                      {isPickup ? "Store Pickup" : "Doorstep Delivery"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {getStatusBadge(order.status)}
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        order.paymentStatus === "PAID"
                          ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                          : "bg-amber-50 text-amber-800 border border-amber-200"
                      }`}
                    >
                      {order.paymentStatus}
                    </span>
                  </div>
                </div>

                {/* Content Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    {order.itemThumbnailUrl ? (
                      <img
                        src={order.itemThumbnailUrl}
                        alt={order.firstItemName}
                        className="h-12 w-12 rounded-xl object-contain mix-blend-multiply bg-slate-50 border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="h-12 w-12 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                        <Package className="h-6 w-6" />
                      </div>
                    )}
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 line-clamp-1">
                        {order.firstItemName}
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        {order.itemCount} {order.itemCount === 1 ? "item" : "items"} total
                        {order.discount > 0 && (
                          <span className="text-emerald-700 font-medium ml-1.5">
                            (Saved ₹{order.discount.toFixed(2)})
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="text-left sm:text-right">
                    <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider">Total</span>
                    <span className="text-base font-extrabold text-slate-900">₹{order.total.toFixed(2)}</span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100">
                  <Link
                    href={`/account/orders/${order.id}`}
                    className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 transition-colors"
                  >
                    <span>Track & View Details</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isReordering}
                      onClick={() => handleReorder(order.id)}
                      className="rounded-xl h-8 text-[11px] font-bold border-slate-200 bg-white text-slate-700 hover:bg-slate-50 gap-1 shadow-xs"
                    >
                      {isReordering ? (
                        <>
                          <Loader2 className="h-3 w-3 animate-spin" />
                          <span>Adding to Cart...</span>
                        </>
                      ) : (
                        <>
                          <RotateCcw className="h-3 w-3" />
                          <span>Reorder</span>
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

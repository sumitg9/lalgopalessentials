"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Package,
  Clock,
  CheckCircle2,
  XCircle,
  Truck,
  RotateCcw,
  AlertCircle,
  Loader2,
  MapPin,
  CreditCard,
  Receipt,
  Store,
  ShieldCheck,
} from "lucide-react";
import {
  getCustomerOrderDetailsAction,
  reorderAction,
  cancelOrderAction,
} from "@/modules/portal/actions/portal-order.actions";
import { PortalOrderDetailDto } from "@/modules/portal/services/portal-order.service";
import { OrderTrackingTimeline } from "@/modules/portal/components/OrderTrackingTimeline";
import { Button } from "@/components/ui/button";

export default function CustomerOrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const orderId = params.id as string;

  const [order, setOrder] = React.useState<PortalOrderDetailDto | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // Reorder State
  const [isReordering, setIsReordering] = React.useState(false);
  const [reorderSuccessMsg, setReorderSuccessMsg] = React.useState<string | null>(null);

  // Cancel Order Modal State
  const [showCancelModal, setShowCancelModal] = React.useState(false);
  const [cancelReason, setCancelReason] = React.useState("");
  const [isCancelling, setIsCancelling] = React.useState(false);
  const [cancelError, setCancelError] = React.useState<string | null>(null);

  const loadOrderDetails = React.useCallback(async () => {
    if (!orderId) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await getCustomerOrderDetailsAction(orderId);
      if (res.success && res.data) {
        setOrder(res.data);
      } else {
        setError(res.error || "Failed to load order details");
      }
    } catch (_err) {
      setError("Network error while loading order details");
    } finally {
      setIsLoading(false);
    }
  }, [orderId]);

  React.useEffect(() => {
    loadOrderDetails();
  }, [loadOrderDetails]);

  const handleReorder = async () => {
    if (!order) return;
    setIsReordering(true);
    setReorderSuccessMsg(null);
    setError(null);

    try {
      const res = await reorderAction(order.id);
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
      setIsReordering(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!order) return;
    setIsCancelling(true);
    setCancelError(null);

    try {
      const res = await cancelOrderAction(order.id, cancelReason || "Customer cancelled order");
      if (res.success) {
        setShowCancelModal(false);
        loadOrderDetails();
      } else {
        setCancelError(res.error || "Failed to cancel order");
      }
    } catch (_err) {
      setCancelError("Network error during cancellation");
    } finally {
      setIsCancelling(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-20 text-center text-slate-900">
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-emerald-600 mb-3" />
        <p className="text-xs font-semibold text-slate-500">Loading order tracking & details...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="max-w-xl mx-auto text-center p-12 rounded-3xl border border-slate-200 bg-white text-slate-900 space-y-4 shadow-xs">
        <AlertCircle className="mx-auto h-12 w-12 text-rose-600" />
        <h3 className="text-base font-bold text-slate-900">Unable to Load Order</h3>
        <p className="text-xs text-slate-500">{error || "Order not found or unauthorized access."}</p>
        <Link href="/account/orders" className="inline-block pt-2">
          <Button variant="emerald" className="rounded-xl text-xs font-bold px-6 shadow-xs text-white">
            Back to Orders
          </Button>
        </Link>
      </div>
    );
  }

  const isPickup = order.channel === "ONLINE_PICKUP";

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <Link
            href="/account/orders"
            className="text-xs text-slate-500 hover:text-slate-900 flex items-center gap-1 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" /> All Orders
          </Link>
          <span className="text-slate-300">•</span>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Order #{order.orderNumber}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isReordering}
            onClick={handleReorder}
            className="rounded-xl h-9 text-xs font-bold border-slate-200 bg-white text-slate-700 hover:bg-slate-50 gap-1.5 shadow-xs"
          >
            {isReordering ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Reordering...</span>
              </>
            ) : (
              <>
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reorder Items</span>
              </>
            )}
          </Button>

          {order.canCancel && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowCancelModal(true)}
              className="rounded-xl h-9 text-xs font-bold border-rose-200 text-rose-700 bg-rose-50 hover:bg-rose-100 shadow-xs"
            >
              Cancel Order
            </Button>
          )}
        </div>
      </div>

      {/* Alerts */}
      {reorderSuccessMsg && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs animate-in fade-in">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{reorderSuccessMsg} Redirecting to cart...</span>
        </div>
      )}

      {/* Timeline Section */}
      <OrderTrackingTimeline timeline={order.timeline} channel={order.channel} />

      {/* Two Column Layout for Order Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Items & Delivery (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Itemized Products List */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 space-y-4 shadow-xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Package className="h-4 w-4 text-emerald-600" />
              <span>Order Items ({order.items.length})</span>
            </h3>

            <div className="divide-y divide-slate-100">
              {order.items.map((item) => (
                <div key={item.id} className="py-3.5 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.productName}
                        className="h-12 w-12 rounded-xl object-contain mix-blend-multiply bg-slate-50 border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="h-12 w-12 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                        <Package className="h-5 w-5" />
                      </div>
                    )}
                    <div>
                      <h4 className="font-bold text-slate-900">{item.productName}</h4>
                      <p className="text-[11px] text-slate-500 font-mono">
                        SKU: {item.sku} • Qty: {item.quantity} × ₹{item.unitPrice.toFixed(2)}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="font-extrabold text-slate-900">₹{item.total.toFixed(2)}</span>
                    {item.discount > 0 && (
                      <span className="text-[10px] text-emerald-700 font-bold block">
                        Saved ₹{item.discount.toFixed(2)}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Fulfillment Address */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 space-y-3 shadow-xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              {isPickup ? (
                <>
                  <Store className="h-4 w-4 text-cyan-600" />
                  <span>Pickup Location</span>
                </>
              ) : (
                <>
                  <MapPin className="h-4 w-4 text-emerald-600" />
                  <span>Delivery Address</span>
                </>
              )}
            </h3>

            {isPickup ? (
              <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200 text-xs space-y-1">
                <p className="font-bold text-slate-900">Lalgopal Essentials (Main Store)</p>
                <p className="text-slate-600">South Deshbandhu Para, Siliguri, West Bengal — 734004</p>
                <p className="text-slate-500 font-mono">Contact: +91 9832017554</p>
              </div>
            ) : order.deliveryAddress ? (
              <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200 text-xs space-y-1">
                <p className="font-bold text-slate-900">
                  {order.deliveryAddress.name || "Customer"} ({order.deliveryAddress.label})
                </p>
                <p className="text-slate-700">
                  {order.deliveryAddress.addressLine1}
                  {order.deliveryAddress.addressLine2 ? `, ${order.deliveryAddress.addressLine2}` : ""}
                </p>
                {order.deliveryAddress.landmark && (
                  <p className="text-slate-500">Landmark: {order.deliveryAddress.landmark}</p>
                )}
                <p className="text-slate-500">
                  {order.deliveryAddress.city}, {order.deliveryAddress.state} — {order.deliveryAddress.postalCode}
                </p>
                {order.deliveryAddress.phone && (
                  <p className="text-slate-500 font-mono">Phone: {order.deliveryAddress.phone}</p>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-500">No specific delivery address recorded.</p>
            )}
          </div>
        </div>

        {/* Right Column: Pricing & Payment Summary (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Pricing Breakdown */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 space-y-3.5 shadow-xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 border-b border-slate-200 pb-2.5">
              <Receipt className="h-4 w-4 text-emerald-600" />
              <span>Bill Summary</span>
            </h3>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Items Subtotal:</span>
                <span className="font-semibold text-slate-900">₹{order.pricing.subtotal.toFixed(2)}</span>
              </div>

              {order.pricing.itemDiscounts > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Product Discount:</span>
                  <span>-₹{order.pricing.itemDiscounts.toFixed(2)}</span>
                </div>
              )}

              {order.pricing.couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Coupon Savings:</span>
                  <span>-₹{order.pricing.couponDiscount.toFixed(2)}</span>
                </div>
              )}

              {order.pricing.rewardDiscount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Reward Points Discount:</span>
                  <span>-₹{order.pricing.rewardDiscount.toFixed(2)}</span>
                </div>
              )}

              {order.pricing.cashbackDiscount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Cashback Wallet Used:</span>
                  <span>-₹{order.pricing.cashbackDiscount.toFixed(2)}</span>
                </div>
              )}

              <div className="flex justify-between text-slate-600">
                <span>Delivery Fee:</span>
                <span className="font-semibold text-slate-900">
                  {order.pricing.deliveryFee === 0 ? "FREE" : `₹${order.pricing.deliveryFee.toFixed(2)}`}
                </span>
              </div>

              <div className="border-t border-slate-200 pt-2.5 flex justify-between items-center text-sm font-extrabold text-slate-900">
                <span>Total Amount:</span>
                <span className="text-emerald-700 text-base">₹{order.pricing.total.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Payment Status Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 space-y-3 shadow-xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <CreditCard className="h-4 w-4 text-cyan-600" />
              <span>Payment Details</span>
            </h3>

            <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Payment Method:</span>
                <strong className="text-slate-900">{order.payment?.method || "CASH"}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment Status:</span>
                <span
                  className={`font-bold px-1.5 py-0.5 rounded text-[10px] ${
                    order.paymentStatus === "PAID"
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      : "bg-amber-50 text-amber-800 border border-amber-200"
                  }`}
                >
                  {order.paymentStatus}
                </span>
              </div>
              {order.payment?.transactionReference && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Reference:</span>
                  <span className="font-mono text-slate-700 text-[11px] truncate max-w-[160px]">
                    {order.payment.transactionReference}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Cancellation Confirmation Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 flex items-center justify-center">
                <XCircle className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Cancel Order #{order.orderNumber}?</h3>
                <p className="text-[11px] text-slate-500">This action will release items back to inventory.</p>
              </div>
            </div>

            {cancelError && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{cancelError}</span>
              </div>
            )}

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Reason for cancellation</label>
              <textarea
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="e.g. Placed order by mistake, changed mind, or wrong delivery address"
                rows={3}
                className="w-full rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowCancelModal(false)}
                className="rounded-xl text-xs font-bold border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              >
                Keep Order
              </Button>
              <Button
                type="button"
                disabled={isCancelling}
                onClick={handleConfirmCancel}
                className="rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white gap-1.5 shadow-xs"
              >
                {isCancelling ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Cancelling...</span>
                  </>
                ) : (
                  <span>Confirm Cancellation</span>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShoppingBag,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
  Truck,
  Store,
  MapPin,
} from "lucide-react";
import {
  getCheckoutDataAction,
  calculateCheckoutAction,
  createPortalOrderAction,
} from "@/modules/portal/actions/checkout.actions";
import { OrderChannel, PaymentMethod } from "@/types/prisma-enums";
import { PortalCheckoutCalculationResult } from "@/types/portal.types";
import { DeliveryChannelSelector } from "@/modules/portal/components/DeliveryChannelSelector";
import { AddressSelector } from "@/modules/portal/components/AddressSelector";
import { CouponRewardWalletBox } from "@/modules/portal/components/CouponRewardWalletBox";
import { PaymentMethodSelector } from "@/modules/portal/components/PaymentMethodSelector";
import { CheckoutReviewBox } from "@/modules/portal/components/CheckoutReviewBox";
import { OnlinePaymentGatewayModal } from "@/modules/portal/components/OnlinePaymentGatewayModal";
import { createPaymentSessionAction } from "@/modules/portal/actions/online-payment.actions";
import { PaymentSessionDto } from "@/modules/portal/services/online-payment.service";
import { CustomerPortalHeader } from "@/modules/portal/components/CustomerPortalHeader";
import { emitCartUpdated } from "@/lib/cart-events";
import { Button } from "@/components/ui/button";

export default function CheckoutPage() {
  const router = useRouter();

  // Data state
  const [isLoading, setIsLoading] = React.useState(true);
  const [isPlacingOrder, setIsPlacingOrder] = React.useState(false);
  const [generalError, setGeneralError] = React.useState<string | null>(null);

  const [checkoutData, setCheckoutData] = React.useState<any>(null);
  const [calculation, setCalculation] = React.useState<PortalCheckoutCalculationResult | null>(null);

  // Form State
  const [channel, setChannel] = React.useState<OrderChannel>("ONLINE_DELIVERY");
  const [selectedAddressId, setSelectedAddressId] = React.useState<string | null>(null);
  const [appliedCouponCode, setAppliedCouponCode] = React.useState<string>("");
  const [pointsToRedeem, setPointsToRedeem] = React.useState<number>(0);
  const [cashbackToRedeem, setCashbackToRedeem] = React.useState<number>(0);
  const [paymentMethod, setPaymentMethod] = React.useState<PaymentMethod>("CASH");
  const [orderNotes, setOrderNotes] = React.useState<string>("");

  // Online Payment Gateway Modal State
  const [activePaymentSession, setActivePaymentSession] = React.useState<{
    session: PaymentSessionDto;
    orderId: string;
  } | null>(null);

  // Placed Order Success Modal
  const [placedOrder, setPlacedOrder] = React.useState<{ orderNumber: string; total: number } | null>(null);

  const loadData = React.useCallback(async () => {
    setIsLoading(true);
    setGeneralError(null);
    try {
      const res = await getCheckoutDataAction();
      if (res.success && res.data) {
        setCheckoutData(res.data);
        if (res.data.addresses.length > 0) {
          const defaultAddr = res.data.addresses.find((a: any) => a.isDefault) || res.data.addresses[0];
          setSelectedAddressId(defaultAddr.id);
        }
      } else {
        setGeneralError(res.error || "Failed to load checkout data");
      }
    } catch (_err) {
      setGeneralError("An unexpected error occurred");
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  // Recalculate whenever inputs change
  const runCalculation = React.useCallback(async () => {
    if (!checkoutData || !checkoutData.cart?.items || checkoutData.cart.items.length === 0) return;

    try {
      const res = await calculateCheckoutAction({
        storeId: checkoutData.cart.storeId,
        items: checkoutData.cart.items.map((i: any) => ({
          productId: i.productId,
          variantId: i.variantId,
          quantity: i.quantity,
        })),
        couponCode: appliedCouponCode,
        pointsToRedeem,
        cashbackToRedeem,
        channel,
        deliveryAddressId: selectedAddressId || undefined,
      });

      if (res.success && res.data) {
        setCalculation(res.data);
      }
    } catch (_err) {
      // Ignored
    }
  }, [checkoutData, appliedCouponCode, pointsToRedeem, cashbackToRedeem, channel, selectedAddressId]);

  React.useEffect(() => {
    runCalculation();
  }, [runCalculation]);

  const handlePlaceOrder = async () => {
    if (channel === "ONLINE_DELIVERY" && !selectedAddressId) {
      setGeneralError("Please select or add a delivery address");
      return;
    }

    setIsPlacingOrder(true);
    setGeneralError(null);

    try {
      const res = await createPortalOrderAction({
        storeId: checkoutData.cart.storeId,
        channel,
        deliveryAddressId: channel === "ONLINE_DELIVERY" ? (selectedAddressId || undefined) : undefined,
        couponCode: appliedCouponCode || undefined,
        pointsToRedeem,
        cashbackToRedeem,
        paymentMethod,
        notes: orderNotes || undefined,
      });

      if (res.success && res.data) {
        if (paymentMethod !== "CASH") {
          // Initiate online payment session
          const sessionRes = await createPaymentSessionAction(res.data.orderId, paymentMethod);
          if (sessionRes.success && sessionRes.data) {
            setActivePaymentSession({
              session: sessionRes.data,
              orderId: res.data.orderId,
            });
          } else {
            setGeneralError(sessionRes.error || "Failed to initialize online payment session");
          }
        } else {
          // Cash / Pay on Pickup
          emitCartUpdated(0);
          setPlacedOrder({
            orderNumber: res.data.orderNumber,
            total: res.data.total,
          });
        }
      } else {
        setGeneralError(res.error || "Order placement failed");
      }
    } catch (_err) {
      setGeneralError("Failed to process transaction. Please try again.");
    } finally {
      setIsPlacingOrder(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-20 text-center text-white">
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-emerald-500 mb-3" />
        <p className="text-xs font-semibold text-slate-400">Preparing secure checkout...</p>
      </div>
    );
  }

  const isCartEmpty = !checkoutData?.cart || checkoutData.cart.items.length === 0;

  if (isCartEmpty) {
    return (
      <div className="max-w-xl mx-auto text-center p-12 rounded-3xl border border-slate-200 bg-white text-slate-900 space-y-4 shadow-xs mt-12">
        <ShoppingBag className="mx-auto h-16 w-16 text-slate-400" />
        <h2 className="text-xl font-bold">Your Cart is Empty</h2>
        <p className="text-xs text-slate-500">Add items to your cart before proceeding to checkout.</p>
        <Link href="/shop" className="inline-block mt-2">
          <Button variant="emerald" className="rounded-xl text-xs font-bold px-6 shadow-xs text-white">
            Browse Store Catalog
          </Button>
        </Link>
      </div>
    );
  }

  const canPlaceOrder =
    (channel === "ONLINE_PICKUP" || (channel === "ONLINE_DELIVERY" && Boolean(selectedAddressId))) &&
    Boolean(calculation?.isValid);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col pb-16">
      <CustomerPortalHeader />

      <main className="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-6 space-y-6 flex-1">
        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <div className="flex items-center gap-3">
            <Link
              href="/cart"
              className="text-xs text-slate-500 hover:text-slate-900 flex items-center gap-1 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" /> Back to Cart
            </Link>
          <span className="text-slate-300">•</span>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Checkout & Fulfillment
          </h1>
        </div>
      </div>

      {generalError && (
        <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-3.5 text-xs text-rose-700 border border-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{generalError}</span>
        </div>
      )}

      {/* Main Two-Column Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Form Steps (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Step 1: Delivery vs Pickup */}
          <DeliveryChannelSelector channel={channel} onChange={setChannel} />

          {/* Step 2: Address Selection (if Delivery) */}
          {channel === "ONLINE_DELIVERY" && (
            <AddressSelector
              addresses={checkoutData.addresses}
              selectedAddressId={selectedAddressId}
              onSelectAddress={setSelectedAddressId}
              onRefreshAddresses={loadData}
            />
          )}

          {/* Step 3: Coupons & Wallet Rewards */}
          <CouponRewardWalletBox
            availableCoupons={checkoutData.availableCoupons}
            appliedCouponCode={appliedCouponCode}
            onApplyCoupon={(code) => setAppliedCouponCode(code)}
            onRemoveCoupon={() => setAppliedCouponCode("")}
            rewardPointsAvailable={checkoutData.rewardPoints}
            pointsToRedeem={pointsToRedeem}
            onPointsChange={setPointsToRedeem}
            cashbackBalanceAvailable={checkoutData.cashbackBalance}
            cashbackToRedeem={cashbackToRedeem}
            onCashbackChange={setCashbackToRedeem}
          />

          {/* Step 4: Payment Method */}
          <PaymentMethodSelector
            paymentMethod={paymentMethod}
            onChange={setPaymentMethod}
            channel={channel}
          />

          {/* Step 5: Order Notes (Optional) */}
          <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-2 text-slate-900 shadow-xs">
            <label className="text-xs font-bold text-slate-800 block">Delivery Instructions / Notes (Optional)</label>
            <input
              type="text"
              value={orderNotes}
              onChange={(e) => setOrderNotes(e.target.value)}
              placeholder="e.g. Ring bell, leave at reception, or preferred delivery timing"
              className="w-full h-10 rounded-xl bg-slate-50 border border-slate-200 px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Right Column: Authoritative Review & Place Order (5 cols) */}
        <div className="lg:col-span-5">
          {calculation && (
            <CheckoutReviewBox
              calculation={calculation}
              isPlacingOrder={isPlacingOrder}
              onPlaceOrder={handlePlaceOrder}
              canPlaceOrder={canPlaceOrder}
            />
          )}
        </div>
      </div>

      {/* Success Modal */}
      {placedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-4">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center text-slate-900 shadow-2xl space-y-5 animate-in fade-in zoom-in duration-300">
            <div className="h-16 w-16 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 mx-auto flex items-center justify-center shadow-xs">
              <CheckCircle2 className="h-10 w-10" />
            </div>

            <div className="space-y-1">
              <h3 className="text-2xl font-black text-slate-900">Order Confirmed!</h3>
              <p className="text-xs text-slate-500">
                Thank you for ordering with Lalgopal Essentials Siliguri.
              </p>
            </div>

            <div className="rounded-2xl bg-slate-50 p-4 border border-slate-200 space-y-2 text-xs text-left">
              <div className="flex justify-between text-slate-600">
                <span>Order Number:</span>
                <strong className="font-mono text-emerald-700">{placedOrder.orderNumber}</strong>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Total Amount:</span>
                <strong className="text-slate-900">₹{placedOrder.total.toFixed(2)}</strong>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Fulfillment:</span>
                <strong className="text-slate-800">
                  {channel === "ONLINE_DELIVERY" ? "Doorstep Delivery" : "In-Store Pickup"}
                </strong>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 pt-2">
              <Link href="/account">
                <Button variant="emerald" className="w-full rounded-2xl h-11 text-xs font-bold shadow-xs text-white">
                  View in Customer Dashboard
                </Button>
              </Link>
              <Link href="/shop">
                <Button
                  variant="outline"
                  className="w-full rounded-2xl h-11 text-xs font-semibold border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                >
                  Continue Shopping
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}
      </main>

      {/* Online Payment Gateway Modal */}
      {activePaymentSession && (
        <OnlinePaymentGatewayModal
          session={activePaymentSession.session}
          orderId={activePaymentSession.orderId}
          paymentMethod={paymentMethod}
          onSuccess={(orderNumber, total) => {
            emitCartUpdated(0);
            setActivePaymentSession(null);
            setPlacedOrder({ orderNumber, total });
          }}
          onClose={() => setActivePaymentSession(null)}
        />
      )}
    </div>
  );
}


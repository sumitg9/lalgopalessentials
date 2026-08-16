"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  Store,
  LayoutDashboard,
  ShoppingBag,
  ShoppingCart,
  Package,
  Award,
  Wallet,
  Tag,
  MapPin,
  User,
  LogOut,
  HelpCircle,
  Menu,
  X,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CustomerChatbotWidget } from "@/modules/portal/components/CustomerChatbotWidget";
import { getCustomerCartAction } from "@/modules/portal/actions/cart.actions";
import { CART_UPDATED_EVENT, CartUpdatedDetail } from "@/lib/cart-events";

const NAV_LINKS = [
  { href: "/account", label: "Dashboard", icon: LayoutDashboard },
  { href: "/shop", label: "Shop Store", icon: ShoppingBag },
  { href: "/account#orders", label: "My Orders", icon: Package },
  { href: "/account#rewards", label: "Reward Points", icon: Award },
  { href: "/account#cashback", label: "Cashback Wallet", icon: Wallet },
  { href: "/account#coupons", label: "Coupons & Offers", icon: Tag },
  { href: "/account#addresses", label: "Saved Addresses", icon: MapPin },
];

export default function CustomerAccountLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [cartItemCount, setCartItemCount] = React.useState(0);
  const [isBouncing, setIsBouncing] = React.useState(false);

  // Fetch authoritative cart item count
  const loadCartCount = React.useCallback(async () => {
    try {
      const res = await getCustomerCartAction();
      if (res.success && res.data) {
        setCartItemCount(res.data.itemCount);
      }
    } catch (_err) {
      // ignore
    }
  }, []);

  React.useEffect(() => {
    loadCartCount();

    const handleCartUpdated = (e: Event) => {
      const customEvent = e as CustomEvent<CartUpdatedDetail>;
      if (customEvent.detail?.itemCount !== undefined) {
        setCartItemCount(customEvent.detail.itemCount);
      } else {
        loadCartCount();
      }
      setIsBouncing(true);
      setTimeout(() => setIsBouncing(false), 700);
    };

    window.addEventListener(CART_UPDATED_EVENT, handleCartUpdated);
    const handleFocus = () => loadCartCount();
    window.addEventListener("focus", handleFocus);

    return () => {
      window.removeEventListener(CART_UPDATED_EVENT, handleCartUpdated);
      window.removeEventListener("focus", handleFocus);
    };
  }, [loadCartCount, pathname]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col selection:bg-emerald-500 selection:text-white pb-20 md:pb-6">
      {/* Top Customer Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md shadow-sm">
        <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-12 h-16 flex items-center justify-between">
          {/* Logo & Store Info */}
          <div className="flex items-center gap-3">
            <Link href="/account" className="flex items-center gap-2.5 group">
              <div className="h-10 w-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-md shadow-emerald-600/20 group-hover:scale-105 transition-transform">
                <Store className="h-5 w-5" />
              </div>
              <div>
                <span className="font-extrabold text-base tracking-tight text-slate-900 block leading-none">
                  LALGOPAL ESSENTIALS
                </span>
                <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider block mt-0.5">
                  South Deshbandhu Para, Siliguri
                </span>
              </div>
            </Link>
          </div>

          {/* Desktop Nav Bar */}
          <nav className="hidden lg:flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
            {NAV_LINKS.slice(0, 5).map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    isActive
                      ? "bg-white text-emerald-700 shadow-sm font-bold"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* User Profile Pill & Quick Actions */}
          <div className="flex items-center gap-2.5">
            {/* Real-time Shopping Cart Button */}
            <Link href="/cart">
              <Button
                variant="outline"
                size="sm"
                className={`relative border-slate-200 bg-white hover:bg-slate-50 text-slate-700 h-9 px-3 text-xs gap-1.5 rounded-xl shadow-xs transition-all duration-300 ${
                  isBouncing
                    ? "scale-105 border-emerald-500 bg-emerald-50 text-emerald-700 shadow-md shadow-emerald-500/20"
                    : ""
                }`}
              >
                <ShoppingCart
                  className={`h-4 w-4 text-emerald-600 transition-transform duration-300 ${
                    isBouncing ? "scale-125 text-emerald-600" : ""
                  }`}
                />
                <span className="hidden sm:inline font-bold">Cart</span>
                {cartItemCount > 0 && (
                  <span
                    className={`h-5 min-w-[20px] px-1 rounded-full bg-emerald-600 text-white text-[10px] font-black flex items-center justify-center transition-all duration-300 ${
                      isBouncing ? "scale-125 bg-emerald-500 shadow-md shadow-emerald-500/50 animate-bounce" : ""
                    }`}
                  >
                    {cartItemCount}
                  </span>
                )}
              </Button>
            </Link>

            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-xs">
              <div className="h-6 w-6 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-[11px] shadow-xs">
                {session?.user?.name ? session.user.name.charAt(0).toUpperCase() : "U"}
              </div>
              <div className="text-left">
                <p className="font-bold text-slate-900 leading-none">{session?.user?.name || "Customer"}</p>
                <p className="text-[10px] text-slate-500 leading-none mt-0.5 font-mono">{session?.user?.phone || session?.user?.email || ""}</p>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => signOut({ callbackUrl: "/login" })}
              className="border-slate-200 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 text-slate-600 text-xs gap-1.5 h-9 shadow-xs"
              title="Sign Out"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </Button>

            {/* Mobile Menu Trigger */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden text-slate-700 hover:text-slate-900 p-2"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile Slide-down Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-b border-slate-200 bg-white/95 backdrop-blur-xl px-4 py-3 space-y-1 animate-in slide-in-from-top-2 shadow-lg">
            {NAV_LINKS.map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 text-emerald-600" />
                    <span>{link.label}</span>
                  </div>
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                </Link>
              );
            })}
          </div>
        )}
      </header>

      {/* Main Account Page Content */}
      <main className="flex-1 w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-6">
        {children}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-xl border-t border-slate-200 h-16 flex items-center justify-around px-2 shadow-lg">
        <Link
          href="/account"
          className={`flex flex-col items-center gap-1 text-[10px] font-semibold py-1 px-3 rounded-lg transition-colors ${
            pathname === "/account" ? "text-emerald-600 font-bold" : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <LayoutDashboard className="h-5 w-5" />
          <span>Dashboard</span>
        </Link>
        <Link
          href="/shop"
          className="flex flex-col items-center gap-1 text-[10px] font-semibold py-1 px-3 rounded-lg text-slate-500 hover:text-slate-800 transition-colors"
        >
          <ShoppingBag className="h-5 w-5" />
          <span>Shop</span>
        </Link>
        <Link
          href="/account#orders"
          className="flex flex-col items-center gap-1 text-[10px] font-semibold py-1 px-3 rounded-lg text-slate-500 hover:text-slate-800 transition-colors"
        >
          <Package className="h-5 w-5" />
          <span>Orders</span>
        </Link>
        <Link
          href="/account#cashback"
          className="flex flex-col items-center gap-1 text-[10px] font-semibold py-1 px-3 rounded-lg text-slate-500 hover:text-slate-800 transition-colors"
        >
          <Wallet className="h-5 w-5" />
          <span>Wallet</span>
        </Link>
        <Link
          href="/account#coupons"
          className="flex flex-col items-center gap-1 text-[10px] font-semibold py-1 px-3 rounded-lg text-slate-500 hover:text-slate-800 transition-colors"
        >
          <Tag className="h-5 w-5" />
          <span>Offers</span>
        </Link>
      </nav>

      {/* Floating AI Support Assistant */}
      <CustomerChatbotWidget />
    </div>
  );
}

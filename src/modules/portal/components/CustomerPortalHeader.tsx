"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import {
  Store,
  ShoppingBag,
  ShoppingCart,
  User,
  Package,
  Award,
  Wallet,
  Tag,
  LogOut,
  LogIn,
  Menu,
  X,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCustomerCartAction } from "@/modules/portal/actions/cart.actions";
import { usePortalCart } from "../context/PortalCartContext";

export function CustomerPortalHeader() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { itemCount: cartItemCount } = usePortalCart();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [isBouncing, setIsBouncing] = React.useState(false);

  // Trigger bounce animation when cart item count changes
  React.useEffect(() => {
    if (cartItemCount > 0) {
      setIsBouncing(true);
      const timer = setTimeout(() => setIsBouncing(false), 700);
      return () => clearTimeout(timer);
    }
  }, [cartItemCount]);

  const navLinks = [
    { href: "/shop", label: "Shop Products", icon: ShoppingBag },
    { href: "/account#offers", label: "Coupons & Offers", icon: Tag },
    { href: "/account/rewards", label: "Rewards", icon: Award },
    { href: "/account/orders", label: "Track Orders", icon: Package },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md text-slate-800 shadow-sm">
      <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-12 h-16 flex items-center justify-between gap-4">
        {/* Brand / Logo */}
        <div className="flex items-center gap-3">
          <Link href="/shop" className="flex items-center gap-2.5 group">
            <div className="h-10 w-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-md shadow-emerald-600/20 group-hover:scale-105 transition-transform">
              <Store className="h-5 w-5" />
            </div>
            <div>
              <span className="font-extrabold text-base tracking-tight text-slate-900 block leading-none">
                LALGOPAL ESSENTIALS
              </span>
              <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider block mt-0.5">
                Siliguri Online Store
              </span>
            </div>
          </Link>
        </div>

        {/* Desktop Nav Links */}
        <nav className="hidden md:flex items-center gap-1 bg-slate-100 px-2 py-1 rounded-xl border border-slate-200">
          {navLinks.map((link) => {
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

        {/* Right Action Icons: Cart & Account */}
        <div className="flex items-center gap-2.5">
          {/* Shopping Cart Button */}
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

          {/* Account Profile or Login */}
          {session?.user ? (
            <div className="flex items-center gap-2">
              <Link href="/account">
                <Button
                  variant="emerald"
                  size="sm"
                  className="h-9 px-3 text-xs font-bold gap-1.5 rounded-xl shadow-sm text-white"
                >
                  <User className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{session.user.name || "My Account"}</span>
                  <span className="sm:hidden">Account</span>
                </Button>
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <Link href="/login?callbackUrl=/shop">
                <Button
                  variant="outline"
                  size="sm"
                  className="border-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-50 h-9 px-3 text-xs gap-1 rounded-xl shadow-xs"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Sign In</span>
                </Button>
              </Link>
            </div>
          )}

          {/* Mobile Menu Button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden text-slate-700 hover:text-slate-900 p-2"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-slate-200 bg-white/95 backdrop-blur-xl px-4 py-3 space-y-1 animate-in slide-in-from-top-2 shadow-lg">
          {navLinks.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900"
              >
                <Icon className="h-4 w-4 text-emerald-600" />
                <span>{link.label}</span>
              </Link>
            );
          })}
          {session?.user && (
            <Link
              href="/account"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-emerald-600 hover:bg-emerald-50"
            >
              <User className="h-4 w-4" />
              <span>Customer Dashboard</span>
            </Link>
          )}
        </div>
      )}
    </header>
  );
}

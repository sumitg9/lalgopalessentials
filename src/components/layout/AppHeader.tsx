"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import {
  Search,
  ShoppingBag,
  User,
  Menu,
  ShieldCheck,
  CheckCircle2,
  LogOut,
  X,
  Package,
  Barcode,
  Tag,
  ArrowRight,
} from "lucide-react";
import { AppBreadcrumbs } from "./AppBreadcrumbs";
import { StoreSwitcher } from "./StoreSwitcher";
import { NotificationCenter } from "./NotificationCenter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { searchGlobalAction } from "@/actions/search.actions";
import { SearchResultItem } from "@/services/search.service";

interface AppHeaderProps {
  onToggleMobileSidebar?: () => void;
}

export function AppHeader({ onToggleMobileSidebar }: AppHeaderProps) {
  const router = useRouter();
  const { data: session } = useSession();
  const isPosEnabled = isFeatureEnabled("pos");

  const userName = session?.user?.name || "Store Admin";
  const userEmail = session?.user?.email || "admin@lalgopal.com";
  const userRole = session?.user?.roles?.[0] || (session?.user?.isSuperAdmin ? "SUPER_ADMIN" : "CASHIER");

  // Search state
  const [searchQuery, setSearchQuery] = React.useState("");
  const [searchResults, setSearchResults] = React.useState<SearchResultItem[]>([]);
  const [isSearching, setIsSearching] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);

  React.useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      setSearchOpen(false);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const results = await searchGlobalAction(trimmed);
        setSearchResults(results);
        setSearchOpen(true);
      } catch (err) {
        console.error("Global search error:", err);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && searchQuery.trim()) {
      setSearchOpen(false);
      router.push(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
    } else if (e.key === "Escape") {
      setSearchOpen(false);
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "Barcodes":
        return <Barcode className="h-3.5 w-3.5 text-blue-500 shrink-0" />;
      case "SKUs":
        return <Tag className="h-3.5 w-3.5 text-amber-500 shrink-0" />;
      default:
        return <Package className="h-3.5 w-3.5 text-emerald-500 shrink-0" />;
    }
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 w-full items-center justify-between border-b bg-card/85 px-6 backdrop-blur-md">
      {/* Left: Mobile Toggle, Store Switcher & Breadcrumbs */}
      <div className="flex items-center space-x-4">
        <button
          onClick={onToggleMobileSidebar}
          className="md:hidden rounded-lg p-2 hover:bg-muted text-muted-foreground"
        >
          <Menu className="h-5 w-5" />
        </button>
        <StoreSwitcher />
        <div className="hidden sm:block">
          <AppBreadcrumbs />
        </div>
      </div>

      {/* Center: Global Search */}
      {/* <div className="hidden lg:flex items-center max-w-md w-full mx-4 relative">
        <div className="relative w-full">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search products, SKUs, barcodes... (Press Enter to view catalog)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => {
              if (searchQuery.trim().length >= 2 && searchResults.length > 0) {
                setSearchOpen(true);
              }
            }}
            onKeyDown={handleKeyDown}
            className="pl-9 pr-8 bg-muted/40 border-muted focus:bg-background transition-colors h-9 text-xs"
          />
          {searchQuery && (
            <button
              onClick={() => {
                setSearchQuery("");
                setSearchOpen(false);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div> */}

      {/* Global Search Results Overlay */}
      {/* {searchOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setSearchOpen(false)} />
            <div className="absolute top-full left-0 right-0 mt-2 z-50 rounded-xl border bg-card p-3 shadow-2xl animate-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
                <span>Search Results ({searchResults.length})</span>
                {isSearching && <span className="text-emerald-600 animate-pulse text-[10px] lowercase font-normal">searching...</span>}
              </div>

              {isSearching && searchResults.length === 0 ? (
                <p className="text-xs text-muted-foreground py-4 text-center">Searching catalog & database...</p>
              ) : searchResults.length === 0 ? (
                <div className="py-4 text-center space-y-2">
                  <p className="text-xs text-muted-foreground">No items found matching "{searchQuery}"</p>
                  <Link
                    href={`/products?search=${encodeURIComponent(searchQuery.trim())}`}
                    onClick={() => setSearchOpen(false)}
                    className="inline-flex items-center gap-1 text-xs text-emerald-600 hover:underline font-medium"
                  >
                    Open Product Table search <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              ) : (
                <div className="space-y-1 max-h-72 overflow-y-auto">
                  {searchResults.map((item) => (
                    <Link
                      key={item.id}
                      href={item.href}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/70 transition-colors text-xs group"
                    >
                      <div className="flex items-start gap-2.5 min-w-0 pr-2">
                        <div className="mt-0.5">{getCategoryIcon(item.category)}</div>
                        <div className="min-w-0">
                          <p className="font-semibold text-foreground truncate group-hover:text-emerald-600 transition-colors">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-muted-foreground truncate">{item.subtitle}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {item.badge && (
                          <Badge variant="outline" className="text-[10px] font-semibold border-emerald-200 text-emerald-700 bg-emerald-50/50 dark:bg-emerald-950/20">
                            {item.badge}
                          </Badge>
                        )}
                      </div>
                    </Link>
                  ))}

                  <div className="border-t pt-2 mt-2">
                    <Link
                      href={`/products?search=${encodeURIComponent(searchQuery.trim())}`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center justify-center gap-1.5 py-1.5 px-2 text-xs font-semibold text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/30 rounded-md transition-colors"
                    >
                      View all results in Product Catalog Table
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div> */}

      {/* Right: POS Launch, Notifications & Profile User Menu */}
      <div className="flex items-center space-x-3">
        {/* Quick POS Launch Button */}
        {isPosEnabled && (
          <Link href="/pos">
            <Button variant="emerald" size="sm" className="gap-2 shadow-sm font-semibold text-xs">
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">POS Billing</span>
            </Button>
          </Link>
        )}

        {/* Core System Status Badge */}
        <Badge variant="outline" className="hidden xl:inline-flex gap-1.5 py-1 px-2.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
          <span className="text-xs font-medium">Phase 3 Shell Active</span>
        </Badge>

        {/* Notification Center Dropdown */}
        <NotificationCenter />

        {/* User Profile Dropdown & Signout */}
        <div className="flex items-center space-x-3 border-l pl-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600 text-white font-semibold text-sm shadow">
            <User className="h-5 w-5" />
          </div>
          <div className="hidden sm:flex flex-col text-left">
            <span className="text-xs font-semibold leading-tight text-foreground truncate max-w-[120px]">{userName}</span>
            <span className="text-[10px] text-muted-foreground font-medium flex items-center gap-1">
              <ShieldCheck className="h-3 w-3 text-emerald-600" /> {userRole.replace("_", " ")}
            </span>
          </div>

          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            title={`Sign Out (${userEmail})`}
            className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors ml-1"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}

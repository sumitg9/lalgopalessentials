"use client";

import * as React from "react";
import Link from "next/link";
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
} from "lucide-react";
import { AppBreadcrumbs } from "./AppBreadcrumbs";
import { StoreSwitcher } from "./StoreSwitcher";
import { NotificationCenter } from "./NotificationCenter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { SearchService, SearchResultItem } from "@/services/search.service";

interface AppHeaderProps {
  onToggleMobileSidebar?: () => void;
}

export function AppHeader({ onToggleMobileSidebar }: AppHeaderProps) {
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
    if (searchQuery.trim().length >= 2) {
      setIsSearching(true);
      SearchService.searchGlobal(searchQuery).then((results) => {
        setSearchResults(results);
        setIsSearching(false);
        setSearchOpen(true);
      });
    } else {
      setSearchResults([]);
      setSearchOpen(false);
    }
  }, [searchQuery]);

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
      <div className="hidden lg:flex items-center max-w-md w-full mx-4 relative">
        <div className="relative w-full">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search products, SKUs, barcodes, customers, orders..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 pr-8 bg-muted/40 border-muted focus:bg-background transition-colors h-9 text-xs"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Global Search Results Overlay */}
        {searchOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setSearchOpen(false)} />
            <div className="absolute top-full left-0 right-0 mt-2 z-50 rounded-xl border bg-card p-3 shadow-2xl animate-in zoom-in-95 duration-150">
              <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                Search Results ({searchResults.length})
              </div>
              {isSearching ? (
                <p className="text-xs text-muted-foreground py-4 text-center">Searching catalog...</p>
              ) : searchResults.length === 0 ? (
                <p className="text-xs text-muted-foreground py-4 text-center">No items found matching "{searchQuery}"</p>
              ) : (
                <div className="space-y-1.5 max-h-64 overflow-y-auto">
                  {searchResults.map((item) => (
                    <Link
                      key={item.id}
                      href={item.href}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center justify-between p-2 rounded-lg hover:bg-muted transition-colors text-xs"
                    >
                      <div>
                        <p className="font-semibold text-foreground">{item.title}</p>
                        <p className="text-[11px] text-muted-foreground">{item.subtitle}</p>
                      </div>
                      {item.badge && <Badge variant="success" className="text-[10px]">{item.badge}</Badge>}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>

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

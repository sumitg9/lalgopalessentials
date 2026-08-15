"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Home } from "lucide-react";

const ROUTE_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  pos: "POS Billing Terminal",
  products: "Products Catalog",
  inventory: "Stock & Inventory",
  barcode: "Barcode Engine",
  orders: "Orders & Invoices",
  customers: "Customers Directory",
  rewards: "Loyalty Rewards",
  coupons: "Coupons & Vouchers",
  discounts: "Discount Rules",
  offers: "Promotions & Offers",
  combos: "Product Bundles",
  suppliers: "Vendors & Suppliers",
  purchases: "Purchase Orders",
  reports: "Reports & Analytics",
  notifications: "Notifications",
  settings: "Store Settings",
};

export function AppBreadcrumbs() {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);

  if (segments.length === 0) {
    return (
      <nav className="flex items-center space-x-2 text-sm text-muted-foreground">
        <Home className="h-4 w-4 text-emerald-600" />
        <span>/</span>
        <span className="font-semibold text-foreground">Dashboard</span>
      </nav>
    );
  }

  return (
    <nav className="flex items-center space-x-2 text-sm text-muted-foreground">
      <Link href="/dashboard" className="hover:text-foreground flex items-center transition-colors">
        <Home className="h-4 w-4 text-emerald-600" />
      </Link>
      {segments.map((segment, index) => {
        const href = `/${segments.slice(0, index + 1).join("/")}`;
        const isLast = index === segments.length - 1;
        const label = ROUTE_LABELS[segment] || segment.replace(/-/g, " ");

        return (
          <React.Fragment key={href}>
            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
            {isLast ? (
              <span className="font-semibold text-foreground capitalize truncate">{label}</span>
            ) : (
              <Link href={href} className="hover:text-foreground capitalize transition-colors">
                {label}
              </Link>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}

"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Boxes,
  Barcode,
  ShoppingBag,
  Receipt,
  Users,
  Award,
  Ticket,
  Percent,
  Sparkles,
  Layers,
  Truck,
  ShoppingCart,
  BarChart3,
  Bell,
  Settings,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Store,
  Shield,
  FolderTree,
  Tags,
  Ruler,
  TrendingUp,
  History,
  AlertTriangle,
  FileText,
  UserCheck,
  Printer,
  SlidersHorizontal,
  Calculator,
  Landmark,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { isFeatureEnabled, hasPermission } from "@/lib/feature-flags";
import { NavItem, UserSession } from "@/types";
import { Badge } from "@/components/ui/badge";

interface NavSection {
  title: string;
  items: NavItem[];
}

const SIDEBAR_SECTIONS: NavSection[] = [
  {
    title: "Main",
    items: [
      { title: "Dashboard", href: "/dashboard", icon: "LayoutDashboard", requiredPermission: "dashboard.view" },
    ],
  },
  {
    title: "Customer Storefront",
    items: [
      { title: "Online Catalog (Shop)", href: "/shop", icon: "ShoppingBag", badge: "Store" },
      { title: "Customer Dashboard", href: "/account", icon: "Users" },
      { title: "Shopping Cart", href: "/cart", icon: "ShoppingCart" },
    ],
  },
  {
    title: "Sales & POS",
    items: [
      { title: "POS Terminal", href: "/pos", icon: "ShoppingBag", featureKey: "pos", requiredPermission: "pos.access", badge: "Live" },
      { title: "Cash Register", href: "/pos/register", icon: "Landmark", featureKey: "pos", requiredPermission: "pos.access" },
      { title: "Sales Transactions", href: "/pos/transactions", icon: "History", featureKey: "pos", requiredPermission: "pos.access" },
      { title: "Orders & Receipts", href: "/orders", icon: "Receipt", featureKey: "orders", requiredPermission: "orders.view" },
    ],
  },
  {
    title: "Catalog",
    items: [
      { title: "Products", href: "/products", icon: "Package", featureKey: "products", requiredPermission: "products.view" },
      { title: "Categories", href: "/categories", icon: "FolderTree", featureKey: "products", requiredPermission: "products.view" },
      { title: "Brands", href: "/brands", icon: "Tags", featureKey: "products", requiredPermission: "products.view" },
      { title: "Units", href: "/units", icon: "Ruler", featureKey: "products", requiredPermission: "products.view" },
      { title: "Barcode Hub", href: "/barcode", icon: "Barcode", featureKey: "barcode", requiredPermission: "barcode.view" },
      { title: "Print Barcodes", href: "/barcodes/print", icon: "Printer", featureKey: "barcode", requiredPermission: "barcode.view" },
    ],
  },
  {
    title: "Inventory",
    items: [
      { title: "Stock Levels", href: "/inventory", icon: "Boxes", featureKey: "inventory", requiredPermission: "inventory.view" },
      { title: "Stock Adjustments", href: "/inventory/adjust", icon: "SlidersHorizontal", featureKey: "inventory", requiredPermission: "inventory.adjust" },
      { title: "Stock Valuation", href: "/inventory/valuation", icon: "Calculator", featureKey: "inventory", requiredPermission: "inventory.view" },
      { title: "Stock Movements", href: "/stock-movements", icon: "History", featureKey: "inventory", requiredPermission: "inventory.view" },
      { title: "Low Stock Alerts", href: "/inventory/low-stock", icon: "AlertTriangle", featureKey: "inventory", requiredPermission: "inventory.view" },
      { title: "Out of Stock", href: "/inventory/out-of-stock", icon: "XCircle", featureKey: "inventory", requiredPermission: "inventory.view" },
    ],
  },
  {
    title: "Customers & CRM",
    items: [
      { title: "Customers", href: "/customers", icon: "Users", featureKey: "customers", requiredPermission: "customers.view" },
      { title: "Loyalty Rewards", href: "/rewards", icon: "Award", featureKey: "rewards", requiredPermission: "rewards.view" },
    ],
  },
  {
    title: "Promotions & Offers",
    items: [
      { title: "Promotions Engine", href: "/promotions", icon: "Percent", featureKey: "discounts", requiredPermission: "discounts.view" },
      { title: "Coupon Codes", href: "/coupons", icon: "Ticket", featureKey: "coupons", requiredPermission: "coupons.view" },
      { title: "Combo Bundles", href: "/combos", icon: "Layers", featureKey: "combos", requiredPermission: "combos.view" },
      { title: "Discounts", href: "/discounts", icon: "Sparkles", featureKey: "discounts", requiredPermission: "discounts.view" },
      { title: "Special Offers", href: "/offers", icon: "Sparkles", featureKey: "offers", requiredPermission: "offers.view" },
    ],
  },
  {
    title: "Procurement",
    items: [
      { title: "Suppliers & Vendors", href: "/suppliers", icon: "Truck", featureKey: "suppliers", requiredPermission: "suppliers.view" },
      { title: "Purchase Orders", href: "/purchases", icon: "ShoppingCart", featureKey: "purchases", requiredPermission: "purchases.view" },
    ],
  },
  {
    title: "Reports & Analytics",
    items: [
      { title: "Reports", href: "/reports", icon: "BarChart3", featureKey: "reports", requiredPermission: "reports.view" },
      { title: "Analytics", href: "/analytics", icon: "TrendingUp", featureKey: "reports", requiredPermission: "reports.view" },
    ],
  },
  {
    title: "Administration",
    items: [
      { title: "Users", href: "/users", icon: "UserCheck", requiredPermission: "users.view" },
      { title: "Roles & RBAC", href: "/roles", icon: "Shield", requiredPermission: "roles.view" },
      { title: "Feature Flags", href: "/settings/features", icon: "SlidersHorizontal", featureKey: "settings", requiredPermission: "settings.view" },
      { title: "Store Settings", href: "/settings", icon: "Settings", featureKey: "settings", requiredPermission: "settings.view" },
      { title: "Audit Logs", href: "/audit-logs", icon: "FileText", requiredPermission: "audit.view" },
    ],
  },
];

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  LayoutDashboard,
  Package,
  Boxes,
  Barcode,
  ShoppingBag,
  Receipt,
  Users,
  Award,
  Ticket,
  Percent,
  Sparkles,
  Layers,
  Truck,
  ShoppingCart,
  BarChart3,
  Bell,
  Settings,
  Shield,
  FolderTree,
  Tags,
  Ruler,
  TrendingUp,
  History,
  AlertTriangle,
  FileText,
  UserCheck,
  Printer,
  SlidersHorizontal,
  Calculator,
  Landmark,
  XCircle,
};

interface AppSidebarProps {
  currentUser?: UserSession;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export function AppSidebar({ currentUser, collapsed, onToggleCollapse }: AppSidebarProps) {
  const pathname = usePathname();

  // Collapsible section state
  const [collapsedSections, setCollapsedSections] = React.useState<Record<string, boolean>>({});

  const toggleSection = (sectionTitle: string) => {
    setCollapsedSections((prev) => ({
      ...prev,
      [sectionTitle]: !prev[sectionTitle],
    }));
  };

  // Filter sections and items based on Feature Flags AND RBAC Permissions
  const filteredSections = SIDEBAR_SECTIONS.map((section) => {
    const visibleItems = section.items.filter((item) => {
      if (item.featureKey && !isFeatureEnabled(item.featureKey)) {
        return false;
      }
      if (currentUser && item.requiredPermission && !hasPermission(currentUser, item.requiredPermission)) {
        return false;
      }
      return true;
    });

    return {
      title: section.title,
      items: visibleItems,
    };
  }).filter((section) => section.items.length > 0);

  return (
    <aside
      className={cn(
        "relative flex flex-col border-r bg-sidebar text-sidebar-foreground transition-all duration-300 ease-in-out z-30 select-none",
        collapsed ? "w-20" : "w-64"
      )}
    >
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between px-4 border-b border-sidebar-border shrink-0">
        <Link href="/dashboard" className="flex items-center space-x-3 overflow-hidden">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-md">
            <Store className="h-6 w-6" />
          </div>
          {!collapsed && (
            <div className="flex flex-col truncate">
              <span className="font-bold text-sm leading-tight text-white tracking-wide">
                LALGOPAL
              </span>
              <span className="text-[11px] text-emerald-400 font-medium tracking-wider">
                ESSENTIALS POS
              </span>
            </div>
          )}
        </Link>
        <button
          onClick={onToggleCollapse}
          className="hidden md:flex h-7 w-7 items-center justify-center rounded-lg bg-sidebar-accent text-sidebar-foreground hover:bg-emerald-600 hover:text-white transition-colors"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      {/* Navigation Sections */}
      <div className="flex-1 overflow-y-auto py-3 px-3 space-y-4">
        {filteredSections.map((section) => {
          const isSectionCollapsed = collapsedSections[section.title];

          return (
            <div key={section.title} className="space-y-1">
              {!collapsed && (
                <button
                  onClick={() => toggleSection(section.title)}
                  className="flex w-full items-center justify-between px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-sidebar-foreground/60 hover:text-white transition-colors"
                >
                  <span>{section.title}</span>
                  <ChevronDown
                    className={cn(
                      "h-3 w-3 transition-transform duration-200",
                      isSectionCollapsed && "-rotate-90"
                    )}
                  />
                </button>
              )}

              {(!isSectionCollapsed || collapsed) && (
                <div className="space-y-1">
                  {section.items.map((item) => {
                    const IconComponent = ICON_MAP[item.icon] || LayoutDashboard;
                    const isActive =
                      pathname === item.href ||
                      (item.href !== "/dashboard" && pathname?.startsWith(item.href));

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        title={collapsed ? item.title : undefined}
                        className={cn(
                          "flex items-center space-x-3 rounded-lg px-3 py-2 text-xs font-medium transition-all group relative",
                          isActive
                            ? "bg-emerald-600 text-white font-semibold shadow-sm"
                            : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-white"
                        )}
                      >
                        <IconComponent
                          className={cn(
                            "h-4 w-4 shrink-0 transition-transform group-hover:scale-110",
                            isActive && "text-white"
                          )}
                        />
                        {!collapsed && <span className="truncate flex-1">{item.title}</span>}
                        {!collapsed && item.badge && (
                          <Badge variant="success" className="ml-auto text-[9px] px-1.5 py-0">
                            {item.badge}
                          </Badge>
                        )}
                        {collapsed && (
                          <div className="absolute left-full ml-2 hidden rounded-md bg-zinc-900 px-2 py-1 text-xs text-white group-hover:block z-50 whitespace-nowrap shadow-lg">
                            {item.title}
                          </div>
                        )}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer / Active Store Status */}
      {!collapsed && (
        <div className="p-3 border-t border-sidebar-border bg-sidebar-accent/40 m-2 rounded-xl text-xs">
          <div className="flex items-center justify-between text-sidebar-foreground/70 mb-1">
            <span>Terminal #01</span>
            <span className="inline-flex items-center text-emerald-400 font-semibold text-[11px]">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse mr-1.5" />
              ONLINE
            </span>
          </div>
          <p className="text-[10px] text-muted-foreground truncate">Lalgopal Main Market</p>
        </div>
      )}
    </aside>
  );
}

"use client";

import * as React from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  ShoppingBag,
  PackagePlus,
  UserPlus,
  SlidersHorizontal,
  ShoppingCart,
  BarChart3,
  Zap,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { isFeatureEnabled, hasPermission } from "@/lib/feature-flags";
import { UserSession } from "@/types";

interface ActionItem {
  title: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  featureKey?: string;
  requiredPermission?: string;
  variant?: "emerald" | "default" | "outline" | "secondary";
}

const ACTIONS: ActionItem[] = [
  { title: "New POS Sale", href: "/pos", icon: ShoppingBag, featureKey: "pos", requiredPermission: "pos.access", variant: "emerald" },
  { title: "Add Product SKU", href: "/products?action=new", icon: PackagePlus, featureKey: "products", requiredPermission: "products.create" },
  { title: "Register Customer", href: "/customers?action=new", icon: UserPlus, featureKey: "customers", requiredPermission: "customers.create" },
  { title: "Stock Adjustment", href: "/inventory?action=adjust", icon: SlidersHorizontal, featureKey: "inventory", requiredPermission: "inventory.adjust" },
  { title: "Create Purchase Order", href: "/purchases?action=new", icon: ShoppingCart, featureKey: "purchases", requiredPermission: "purchases.create" },
  { title: "View Reports", href: "/reports", icon: BarChart3, featureKey: "reports", requiredPermission: "reports.view" },
];

export function QuickActionsWidget() {
  const { data: session } = useSession();
  const user = session?.user as unknown as UserSession | undefined;

  const visibleActions = ACTIONS.filter((item) => {
    if (item.featureKey && !isFeatureEnabled(item.featureKey as any)) {
      return false;
    }
    if (item.requiredPermission && !hasPermission(user, item.requiredPermission as any)) {
      return false;
    }
    return true;
  });

  if (visibleActions.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-bold flex items-center gap-2">
          <Zap className="h-5 w-5 text-amber-500" />
          <span>Quick Actions</span>
        </CardTitle>
        <CardDescription className="text-xs">Frequent retail operational shortcuts</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {visibleActions.map((act) => {
            const Icon = act.icon;
            return (
              <Link key={act.title} href={act.href}>
                <Button
                  variant={act.variant || "outline"}
                  className="w-full h-20 flex-col gap-1.5 p-2 text-xs font-semibold shadow-xs"
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  <span className="truncate max-w-full text-[11px]">{act.title}</span>
                </Button>
              </Link>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

"use client";

import * as React from "react";
import { Bell, CheckCheck, AlertTriangle, Info, ShoppingBag } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

interface NotificationItem {
  id: string;
  type: "low_stock" | "order" | "system";
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
}

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "notif_1",
    type: "low_stock",
    title: "Low Stock Alert",
    message: "Pure Cow Ghee 500ml is running critical (2 items remaining).",
    createdAt: "10 mins ago",
    read: false,
  },
  {
    id: "notif_2",
    type: "order",
    title: "High Value Order",
    message: "Order #ORD-2026-0801 completed (Total: ₹2,950.00).",
    createdAt: "25 mins ago",
    read: false,
  },
  {
    id: "notif_3",
    type: "system",
    title: "Modular Core System Ready",
    message: "All 16 feature modules and Phase 2 RBAC active.",
    createdAt: "1 hour ago",
    read: true,
  },
];

export function NotificationCenter() {
  const [open, setOpen] = React.useState(false);
  const [notifications, setNotifications] = React.useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const markAsRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative rounded-full p-2 hover:bg-muted text-muted-foreground transition-colors"
        title="Notifications"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600" />
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-2 z-50 w-80 sm:w-96 rounded-xl border bg-card p-4 shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b pb-3 mb-3">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-sm">Notifications</h3>
                {unreadCount > 0 && (
                  <Badge variant="success" className="text-[10px] px-1.5 py-0">
                    {unreadCount} New
                  </Badge>
                )}
              </div>
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="text-xs text-emerald-600 hover:underline font-medium flex items-center gap-1"
                >
                  <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                </button>
              )}
            </div>

            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {notifications.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-6">No notifications</p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => markAsRead(n.id)}
                    className={cn(
                      "flex items-start gap-3 p-2.5 rounded-lg text-xs transition-colors cursor-pointer border",
                      n.read ? "bg-card/40 border-muted/50 opacity-70" : "bg-muted/40 border-muted font-medium"
                    )}
                  >
                    {n.type === "low_stock" && <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />}
                    {n.type === "order" && <ShoppingBag className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />}
                    {n.type === "system" && <Info className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" />}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-foreground truncate">{n.title}</span>
                        <span className="text-[10px] text-muted-foreground shrink-0">{n.createdAt}</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2">{n.message}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

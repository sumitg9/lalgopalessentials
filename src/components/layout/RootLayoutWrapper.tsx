"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { SessionProvider, useSession } from "next-auth/react";
import { AppSidebar } from "./AppSidebar";
import { AppHeader } from "./AppHeader";
import { ToastProvider } from "@/components/ui/toast";
import { PortalCartProvider } from "@/modules/portal/context/PortalCartContext";
import { UserSession } from "@/types";

interface RootLayoutWrapperProps {
  children: React.ReactNode;
}

const AUTH_STANDALONE_ROUTES = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/unauthorized",
];

function InnerLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const currentUser = session?.user as unknown as UserSession | undefined;

  // Render clean, full-screen layout for Customer Portal & Auth pages
  const isCustomerPortalRoute =
    pathname &&
    (pathname.startsWith("/shop") ||
      pathname.startsWith("/cart") ||
      pathname.startsWith("/checkout") ||
      pathname.startsWith("/account") ||
      AUTH_STANDALONE_ROUTES.includes(pathname));

  if (isCustomerPortalRoute) {
    return <main className="min-h-screen w-full bg-slate-50 text-slate-900 selection:bg-emerald-500 selection:text-white">{children}</main>;
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      {/* Desktop Sidebar */}
      <div className="hidden md:flex h-full">
        <AppSidebar
          currentUser={currentUser}
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed(!collapsed)}
        />
      </div>

      {/* Mobile Overlay Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-50 w-64 h-full">
            <AppSidebar
              currentUser={currentUser}
              collapsed={false}
              onToggleCollapse={() => setMobileOpen(!mobileOpen)}
            />
          </div>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <AppHeader onToggleMobileSidebar={() => setMobileOpen(!mobileOpen)} />
        <main className="flex-1 overflow-y-auto p-6 md:p-8 bg-muted/20">
          {children}
        </main>
      </div>
    </div>
  );
}

export function RootLayoutWrapper({ children }: RootLayoutWrapperProps) {
  return (
    <SessionProvider>
      <PortalCartProvider>
        <ToastProvider>
          <InnerLayout>{children}</InnerLayout>
        </ToastProvider>
      </PortalCartProvider>
    </SessionProvider>
  );
}

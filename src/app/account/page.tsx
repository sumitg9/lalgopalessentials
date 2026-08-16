import * as React from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { CustomerDashboardService } from "@/modules/portal/services/customer-dashboard.service";
import { CustomerWelcomeBanner } from "@/modules/portal/components/CustomerWelcomeBanner";
import { CustomerWalletCards } from "@/modules/portal/components/CustomerWalletCards";
import { ActiveOrderTracker } from "@/modules/portal/components/ActiveOrderTracker";
import { RecentOrdersList } from "@/modules/portal/components/RecentOrdersList";
import { AvailableCouponsGrid } from "@/modules/portal/components/AvailableCouponsGrid";

export default async function CustomerAccountPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/account");
  }

  // Load strictly-scoped customer dashboard data
  let dashboardData;
  try {
    dashboardData = await CustomerDashboardService.getDashboardData(session.user.id);
  } catch (error) {
    console.error("Error loading customer dashboard:", error);
    return (
      <div className="p-8 text-center text-rose-400">
        <p>Failed to load customer profile. Please try refreshing.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* 1. Welcome Header Banner */}
      <CustomerWelcomeBanner
        customer={dashboardData.customer}
        tier={dashboardData.loyalty.tier}
        pointsBalance={dashboardData.loyalty.pointsBalance}
      />

      {/* 2. Active In-Flight Order Tracker (if any deliveries in-flight) */}
      <ActiveOrderTracker activeOrders={dashboardData.activeOrders} />

      {/* 3. Wallet & Loyalty Rewards Dual Cards */}
      <CustomerWalletCards
        wallet={dashboardData.wallet}
        loyalty={dashboardData.loyalty}
      />

      {/* 4. Available Coupons & Active Offers */}
      <AvailableCouponsGrid offers={dashboardData.availableOffers} />

      {/* 5. Recent Orders with 1-Click Reorder */}
      <RecentOrdersList orders={dashboardData.recentOrders} />
    </div>
  );
}

"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { CustomerDashboardService } from "../services/customer-dashboard.service";

/**
 * Server Action to fetch full customer dashboard data.
 * Strictly scoped to session.user.id.
 */
export async function getCustomerDashboardAction(storeId?: string) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return { success: false, error: "Authentication required to view customer dashboard" };
    }

    const data = await CustomerDashboardService.getDashboardData(session.user.id, storeId);
    return {
      success: true,
      data,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to load dashboard data",
    };
  }
}

/**
 * Server Action for 1-Click Quick Reorder.
 * Strictly verifies ownership of orderId against session.user.id.
 */
export async function quickReorderAction(orderId: string, storeId?: string) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return { success: false, error: "Authentication required" };
    }

    const result = await CustomerDashboardService.quickReorder(session.user.id, orderId, storeId);
    return {
      success: true,
      data: result,
      message: `Added ${result.reorderedCount} item(s) to your shopping cart`,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to reorder items",
    };
  }
}

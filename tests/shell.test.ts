import { DashboardService } from "../src/services/dashboard.service";
import { SearchService } from "../src/services/search.service";
import { isFeatureEnabled, hasPermission } from "../src/lib/feature-flags";
import { canAccessStore } from "../src/lib/auth-guards";
import { UserSession } from "../src/types";

async function runShellTests() {
  console.log("🧪 Running Phase 3 Application Shell & Dashboard Test Suite...\n");

  let passedTests = 0;
  let totalTests = 0;

  function assert(condition: boolean, testName: string) {
    totalTests++;
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passedTests++;
    } else {
      console.error(`  ❌ FAIL: ${testName}`);
      throw new Error(`Test failed: ${testName}`);
    }
  }

  // 1. Dashboard Service Tests
  console.log("1. Dashboard Service & Aggregation Tests:");
  const metrics = await DashboardService.getDashboardMetrics("store_delhi_01", "today");
  assert(metrics !== null && typeof metrics === "object", "Dashboard metrics object retrieved successfully");
  assert(typeof metrics.salesSummary.todaySales === "number", "Sales summary contains todaySales number");
  assert(metrics.salesSummary.todaySales >= 0, "Today sales is non-negative");
  assert(typeof metrics.inventorySummary.totalProductsCount === "number", "Inventory summary contains totalProductsCount");
  assert(Array.isArray(metrics.salesTrend) && metrics.salesTrend.length > 0, "Sales trend point array returned");
  assert(Array.isArray(metrics.categorySales) && metrics.categorySales.length > 0, "Category sales distribution array returned");
  assert(Array.isArray(metrics.topProducts) && metrics.topProducts.length > 0, "Top products array returned");
  assert(Array.isArray(metrics.lowStockProducts) && metrics.lowStockProducts.length > 0, "Low stock products array returned");
  assert(Array.isArray(metrics.recentOrders) && metrics.recentOrders.length > 0, "Recent orders array returned");

  // 2. Global Search Service Tests
  console.log("\n2. Global Search Service Tests:");
  const hits = await SearchService.searchGlobal("rice");
  assert(Array.isArray(hits), "Global search query returns array");

  // 3. Feature Flag & Permission Navigation Filtering
  console.log("\n3. Feature Flag & Permission Navigation Filtering Tests:");
  const mockCashier: UserSession = {
    id: "usr_cashier",
    name: "Cashier Dave",
    email: "cashier@lalgopal.com",
    storeId: "store_delhi_01",
    roles: ["CASHIER"],
    permissions: ["dashboard.view", "pos.access", "orders.view"],
    isSuperAdmin: false,
    isActive: true,
  };

  assert(isFeatureEnabled("pos") === true, "POS feature toggle is active in config");
  assert(hasPermission(mockCashier, "pos.access") === true, "Cashier user has pos.access permission");
  assert(hasPermission(mockCashier, "reports.view") === false, "Cashier user lacks reports.view permission");
  assert(hasPermission(mockCashier, "settings.update") === false, "Cashier user lacks settings.update permission");

  // 4. Multi-Store Access Control
  console.log("\n4. Multi-Store Switcher Security Tests:");
  assert(canAccessStore(mockCashier, "store_delhi_01") === true, "User allowed access to assigned store");
  assert(canAccessStore(mockCashier, "store_unauthorized_99") === false, "User denied access to unassigned store");

  console.log(`\n🎉 All ${passedTests}/${totalTests} Phase 3 Shell Tests PASSED Successfully!\n`);
}

runShellTests().catch((err) => {
  console.error("❌ Test Suite Execution Failed:", err);
  process.exit(1);
});

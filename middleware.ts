import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

const STAFF_ROLES = [
  "SUPER_ADMIN",
  "STORE_ADMIN",
  "STORE_MANAGER",
  "CASHIER",
  "INVENTORY_MANAGER",
  "ACCOUNTANT",
];

const ADMIN_ROUTE_PREFIXES = [
  "/dashboard",
  "/pos",
  "/inventory",
  "/products",
  "/barcode",
  "/barcodes",
  "/brands",
  "/categories",
  "/units",
  "/suppliers",
  "/purchases",
  "/reports",
  "/analytics",
  "/audit-logs",
  "/users",
  "/roles",
  "/settings",
  "/discounts",
  "/offers",
  "/combos",
  "/coupons",
  "/customers",
];

/**
 * Next.js Middleware for Request Interception, Session Validation, and RBAC Route Protection.
 * Prevents Customers from accessing Internal Store Admin/POS routes and enforces session security.
 */
export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const isAuth = Boolean(token);
    const pathname = req.nextUrl.pathname;

    const isAuthPage =
      pathname.startsWith("/login") ||
      pathname.startsWith("/register") ||
      pathname.startsWith("/forgot-password") ||
      pathname.startsWith("/reset-password");

    const userRoles = (token?.roles as string[]) || [];
    const isCustomerOnly =
      userRoles.includes("CUSTOMER") &&
      !userRoles.some((r) => STAFF_ROLES.includes(r)) &&
      !token?.isSuperAdmin;

    // 1. Redirect authenticated users away from auth pages
    if (isAuthPage) {
      if (isAuth) {
        if (isCustomerOnly) {
          return NextResponse.redirect(new URL("/account", req.url));
        }
        return NextResponse.redirect(new URL("/dashboard", req.url));
      }
      return null;
    }

    // 2. Block Inactive accounts
    if (isAuth && token?.isActive === false) {
      return NextResponse.redirect(new URL("/login?error=InactiveAccount", req.url));
    }

    // 3. RBAC Separation: Block Customers from accessing Internal Admin/POS routes
    if (isAuth && isCustomerOnly) {
      const isAdminRoute = ADMIN_ROUTE_PREFIXES.some((prefix) => pathname.startsWith(prefix));
      if (isAdminRoute) {
        return NextResponse.redirect(new URL("/unauthorized", req.url));
      }
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized({ token, req }) {
        const pathname = req.nextUrl.pathname;
        const isAuthPage =
          pathname.startsWith("/login") ||
          pathname.startsWith("/register") ||
          pathname.startsWith("/forgot-password") ||
          pathname.startsWith("/reset-password") ||
          pathname.startsWith("/api/auth");

        if (isAuthPage) return true;
        return Boolean(token);
      },
    },
  }
);

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/products/:path*",
    "/inventory/:path*",
    "/pos/:path*",
    "/orders/:path*",
    "/customers/:path*",
    "/rewards/:path*",
    "/coupons/:path*",
    "/discounts/:path*",
    "/offers/:path*",
    "/combos/:path*",
    "/suppliers/:path*",
    "/purchases/:path*",
    "/reports/:path*",
    "/analytics/:path*",
    "/audit-logs/:path*",
    "/barcode/:path*",
    "/barcodes/:path*",
    "/brands/:path*",
    "/categories/:path*",
    "/units/:path*",
    "/notifications/:path*",
    "/settings/:path*",
    "/users/:path*",
    "/roles/:path*",
    "/account/:path*",
    "/checkout/:path*",
    "/addresses/:path*",
    "/login",
    "/register",
  ],
};

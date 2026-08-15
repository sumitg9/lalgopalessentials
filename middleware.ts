import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

/**
 * Next.js Middleware for Request Interception & Route Protection.
 * Protects application routes and enforces valid NextAuth JWT sessions.
 */
export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const isAuth = Boolean(token);
    const isAuthPage =
      req.nextUrl.pathname.startsWith("/login") ||
      req.nextUrl.pathname.startsWith("/forgot-password") ||
      req.nextUrl.pathname.startsWith("/reset-password");

    // Redirect authenticated users away from login page to dashboard
    if (isAuthPage) {
      if (isAuth) {
        return NextResponse.redirect(new URL("/dashboard", req.url));
      }
      return null;
    }

    // Inactive user block
    if (isAuth && token?.isActive === false) {
      return NextResponse.redirect(new URL("/login?error=InactiveAccount", req.url));
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized({ token, req }) {
        const isAuthPage =
          req.nextUrl.pathname.startsWith("/login") ||
          req.nextUrl.pathname.startsWith("/forgot-password") ||
          req.nextUrl.pathname.startsWith("/reset-password") ||
          req.nextUrl.pathname.startsWith("/api/auth");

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
    "/notifications/:path*",
    "/settings/:path*",
    "/users/:path*",
    "/roles/:path*",
    "/login",
  ],
};

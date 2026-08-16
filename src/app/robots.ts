import { MetadataRoute } from "next";

/**
 * Generates production robots.txt rules to protect private store operations and POS screens.
 */
export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://lalgopalessentials.com";

  return {
    rules: {
      userAgent: "*",
      allow: ["/login", "/forgot-password"],
      disallow: [
        "/dashboard/",
        "/pos/",
        "/products/",
        "/inventory/",
        "/orders/",
        "/customers/",
        "/rewards/",
        "/coupons/",
        "/discounts/",
        "/offers/",
        "/combos/",
        "/suppliers/",
        "/purchases/",
        "/reports/",
        "/settings/",
        "/users/",
        "/roles/",
        "/audit-logs/",
        "/api/",
      ],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}

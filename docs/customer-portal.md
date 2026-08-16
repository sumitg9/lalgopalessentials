# Lalgopal Essentials — Customer Portal Production Architecture & Reference Manual

## 1. System Overview & Architecture

The **Lalgopal Essentials Customer Portal** is a production-grade, unified ecommerce and customer self-service application built directly on top of the existing POS and departmental store backend. It enables customers in Siliguri to register, browse products, manage shopping carts, apply stackable discounts, redeem loyalty rewards, checkout via Cash/UPI/Cards, track live fulfillment progress, and interact with a read-only AI support assistant.

### Architecture Highlights
- **Framework**: Next.js 14 (App Router) + React 18 + TypeScript.
- **ORM & Database**: Prisma ORM with Lakebase / Serverless Postgres.
- **Single Source of Truth**: Shared synchronized database across in-store POS, Admin Dashboard, and Customer Portal.
- **Store Scoping**: Single physical store located at **South Deshbandhu Para, Siliguri (Phone: +91 9832017554)**.
- **Pricing & Discounts**: Tax-inclusive pricing (zero customer tax confusion), auto margin calculation, and multi-tier promotions.

---

## 2. Customer Routes & Sitemap

| Route | Purpose | Access Control |
|---|---|---|
| `/register` | Customer Account Registration with phone/email verification | Public |
| `/login` | Customer & Staff Authentication (Credentials / Phone OTP) | Public |
| `/forgot-password` | Self-service password recovery | Public |
| `/reset-password` | Secure token-based password reset | Public |
| `/shop` | Customer Product Catalog with facets, search, and stock status | Public |
| `/shop/[slug]` | Product Details, high-res images, and quick reorder | Public |
| `/cart` | Real-time persisted shopping cart & price calculation | Public / Authenticated |
| `/checkout` | Multi-step checkout wizard (Delivery / Pickup, Address, Wallet, Payment) | Authenticated |
| `/account` | Customer Dashboard (Orders summary, points, cashback, shortcuts) | Authenticated |
| `/account/orders` | Customer Order History & Filtering (`All`, `Pending`, `Delivered`, etc.) | Authenticated |
| `/account/orders/[id]` | Visual Fulfillment Tracking Timeline, Receipts & Cancellation | Authenticated |
| `/account/rewards` | Loyalty Points Ledger, Tier multipliers & Monetary Value ($100\text{ pts} = ₹10$) | Authenticated |
| `/account/cashback` | Cashback Wallet Balance, Lifetime Savings & Activity Ledger | Authenticated |
| `/account/coupons` | Promo Codes, 1-click Copy, Eligibility Engine & Combo Deals | Authenticated |
| `/account/addresses` | Customer Address Book Management (Default tag, Home / Work) | Authenticated |
| `/api/portal/payments/webhook` | Cryptographic HMAC Webhook processor for payment capture & refunds | Webhook Secret Signed |

---

## 3. Core Modules & Engine Breakdown

### A. Authentication & Multi-Tenant Authorization
- **Customer Role & RBAC**: Every registered customer receives a `CUSTOMER` role linked to an isolated CRM `Customer` record.
- **IDOR Protection**: Every service query filters by `customerId: session.user.customer.id`. Cross-customer access to orders, carts, addresses, and wallets is strictly blocked.

### B. Pricing Engine & Discount Layer Hierarchy
When an order or cart is calculated, the server calculates prices in the following sequence:
1. **Base Selling Price**: Line item quantity $\times$ unit selling price.
2. **Combo Discounts**: Bundle savings automatically detected by `ComboEngine`.
3. **Coupon Discounts**: Validated by `CouponService` against minimum spend and customer usage limits.
4. **Loyalty Points Redemption**: $100\text{ reward points} = ₹10\text{ discount}$ ($1\text{ pt} = ₹0.10$), minimum redemption of 100 points.
5. **Cashback Wallet Deduction**: 1:1 INR deduction up to the remaining payable balance.
6. **Delivery Fee**: Free for orders $\ge ₹500$, else ₹40 standard delivery in Siliguri.
7. **Final Total**: Rounded to nearest integer, zero tax surcharge.

### C. Online Payments & Cryptographic Verification
- Supported Payment Methods: Cash on Delivery / Pay on Pickup, UPI QR (GPay, PhonePe, Paytm), Debit/Credit Cards, Net Banking.
- Cryptographic Signature: HMAC SHA256 signature verification prevents client-side price tampering.
- Webhook Idempotency: `api/portal/payments/webhook` handles `payment.captured` and `order.paid` idempotently.

### D. Order Fulfillment & Visual Tracking
- Tracking Milestones: `Order Placed` $\rightarrow$ `Confirmed` $\rightarrow$ `Processing & Packing` $\rightarrow$ `Out for Delivery` / `Ready for Pickup` $\rightarrow$ `Delivered`.
- Restocking & Reversals: Cancellation restores reserved inventory and instantly restores redeemed loyalty points and cashback.

### E. Read-Only AI Support Assistant
- Architecture: `ChatbotService` provides read-only tool orchestration (`getStoreInformation`, `searchProducts`, `getOrderStatus`, `getCustomerRewards`, `getCustomerCashback`, `getAvailableCoupons`).
- Security Guardrails: Prompt injection defenses, zero database modification authority, multi-tenant authorization, and rate limiting.

---

## 4. Environment Variables & Configuration

```env
# Database Connection (Neon / Postgres)
DATABASE_URL="postgresql://user:password@ep-cool-cloud.neon.tech/lalgopal_prod?sslmode=require"

# NextAuth Configuration
NEXTAUTH_URL="https://lalgopalessentials.com"
NEXTAUTH_SECRET="your-super-secure-nextauth-secret-key-32-chars"

# Store Configuration
DEFAULT_STORE_ID="cmsu2u68y0000r6yo5x12tu79"
STORE_PHONE="+919832017554"
STORE_ADDRESS="South Deshbandhu Para, Siliguri, West Bengal 734004"

# Online Payment Gateway (Razorpay / Cashfree)
RAZORPAY_KEY_ID="rzp_live_xxxxxxxxxxxx"
RAZORPAY_KEY_SECRET="your_live_key_secret"
PAYMENT_WEBHOOK_SECRET="your_webhook_signing_secret"

# Optional AI Gateway (pluggable, fallback active by default)
AI_GATEWAY_API_KEY=""
```

---

## 5. Deployment & Production Verification Checklist

- [x] SSL/HTTPS termination enabled.
- [x] Password hashing using bcrypt ($rounds \ge 12$).
- [x] Server-authoritative price calculation (browser inputs never trusted).
- [x] IDOR protections across all customer data endpoints.
- [x] Automated webhook signature verification with replay attack prevention.
- [x] Zero tax rate options clean across all POS and portal flows.

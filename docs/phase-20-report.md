# Phase 20 Deliverable Report: Customer Portal Architecture & Database Foundation

## Executive Summary

Phase 20 establishes the unified customer portal data models, transactional services, immutable cashback ledger, and shopping cart infrastructure without duplicating catalog, inventory, or pricing models. The architecture maintains synchronization between POS, Admin, and the Customer Portal.

---

## 1. Architectural Highlights

### A. Unified Customer Identity & Profile
- Linked `User` and `Customer` in a 1-to-1 relationship (`userId` on `Customer`, back-relation `customer` on `User`).
- Cashiers, Managers, Store Admins, and Self-Service Customers share the same secure `users` table and authentication stack.
- Customer addresses managed in `customer_addresses` supporting labels (`HOME`, `WORK`, `OTHER`), default address flags, and landmark markers.

### B. Persistent Shopping Cart Architecture
- Built `Cart` and `CartItem` models with compound uniqueness `@@unique([storeId, customerId])` and `@@unique([cartId, productId, variantId])`.
- Implemented `CartService` in [cart.service.ts](file:///c:/Users/sumit/Downloads/Projects/lalgopalessentials/src/modules/portal/services/cart.service.ts):
  - Real-time stock validation against live inventory.
  - MRP and selling price resolution from catalog masters.
  - Cart item additions, updates, removals, and auto-clear upon order placement.

### C. Immutable Cashback Wallet & Ledger
- Built `CashbackAccount` (balance, lifetime earned, lifetime used) and append-only `CashbackTransaction` ledger (`EARNED`, `USED`, `EXPIRED`, `REFUNDED`, `ADJUSTED`).
- Implemented `CashbackService` in [cashback.service.ts](file:///c:/Users/sumit/Downloads/Projects/lalgopalessentials/src/modules/rewards/services/cashback.service.ts):
  - Order-level cashback calculation (e.g. 5% on orders > ₹500, up to ₹100).
  - Idempotent earning and debit transactions.
  - Reversal/refund upon order cancellation.
  - Paginated transaction ledger audit.

### D. Authoritative Server-Side Portal Checkout Service
- Implemented `PortalCheckoutService` in [portal-checkout.service.ts](file:///c:/Users/sumit/Downloads/Projects/lalgopalessentials/src/modules/portal/services/portal-checkout.service.ts):
  - Authoritative re-resolution of product prices, active coupon validations, and minimum purchase thresholds.
  - Redemption of Loyalty Reward Points (100 pts = ₹10).
  - Redemption of Customer Cashback Wallet balances.
  - Dynamic delivery fee calculation (free delivery above ₹500, ₹40 under ₹500).
  - Atomic transaction executing order creation, payment recording, inventory deduction, loyalty/cashback debits, and cart clearing.

### E. Fulfillment Lifecycle & Timeline Tracking
- Expanded `Order` model:
  - `cashierId` is optional (`cashier User?` allowing self-service portal checkout).
  - Multi-channel support (`source: CUSTOMER_PORTAL`, `channel: ONLINE_DELIVERY | ONLINE_PICKUP`).
  - Fulfillment lifecycle states: `PENDING` $\rightarrow$ `CONFIRMED` $\rightarrow$ `PROCESSING` $\rightarrow$ `PACKED` $\rightarrow$ `READY_FOR_PICKUP` $\rightarrow$ `OUT_FOR_DELIVERY` $\rightarrow$ `DELIVERED` $\rightarrow$ `COMPLETED`.
  - Implemented `OrderStatusHistory` model and `OrderService.updateOrderStatus` recording fulfillment milestones.

---

## 2. Verification & Automated Test Results

Automated test suite [test-phase-20-customer-portal.ts](file:///c:/Users/sumit/Downloads/Projects/lalgopalessentials/tests/test-phase-20-customer-portal.ts) verified 8 critical test flows:

| Test # | Test Description | Result |
|---|---|---|
| **Test 1** | User $\leftrightarrow$ Customer unified account linkage | **PASSED (100%)** |
| **Test 2** | Customer Address Book creation & retrieval | **PASSED (100%)** |
| **Test 3** | Cashback Account initial balance, earn, use & ledger count | **PASSED (100%)** |
| **Test 4** | Persistent Cart item addition, quantity updates & subtotal calculation | **PASSED (100%)** |
| **Test 5** | Reward Points redemption setup (200 pts) | **PASSED (100%)** |
| **Test 6** | Authoritative server-side checkout calculation (coupons, points, cashback, delivery fee) | **PASSED (100%)** |
| **Test 7** | Online Order creation with UPI payment, stock deduction, and cart auto-clearing | **PASSED (100%)** |
| **Test 8** | Step-by-step order fulfillment timeline transitions (`PROCESSING` $\rightarrow$ `PACKED` $\rightarrow$ `OUT_FOR_DELIVERY` $\rightarrow$ `DELIVERED`) | **PASSED (100%)** |

---

## 3. Regression Test Verification

| Test Suite | Scope | Result |
|---|---|---|
| `test-pos-transactions-flow.ts` | POS sale completion, receipt generation, and transaction voiding | **PASSED (100%)** |
| `test-orders-payments-directory.ts` | Order listings, search/filters, split payments, and refunds | **PASSED (100%)** |
| `npx tsc --noEmit --incremental` | Strict TypeScript compilation across entire repository | **PASSED (0 errors)** |

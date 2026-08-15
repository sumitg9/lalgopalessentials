# Promotions, Coupons & Offers Architecture

## 1. Overview
The Promotions, Coupons & Offers module provides a data-driven pricing and discount engine (`PromotionEngine`) for the Departmental Store POS and Store Management application. It supports Product Discounts, Category Discounts, Cart Discounts, Percentage & Fixed Amount Discounts, Coupon Code validation (`CouponService`), Minimum Order thresholds, Usage Limits, Buy X Get Y offers, and Combo Bundles (`ComboService`).

---

## 2. Server-Side Authoritative Pricing Pipeline
Client-provided prices, discounts, or total amounts are **NEVER trusted**. When checking out or calculating pricing, the client sends product IDs, quantities, customer ID, and an optional coupon code.

The `PromotionEngine` recalculates prices through a deterministic pipeline:
```text
Base Prices (Product Catalog)
  ↓
Line Item Discounts
  ↓
Combo Savings (ComboService)
  ↓
Coupon Discounts (CouponService validation)
  ↓
Taxable Subtotal
  ↓
GST Tax Calculation (TaxService)
  ↓
Round Off Adjustment
  ↓
Grand Total
```

---

## 3. Coupon Validation Rules (`CouponService`)
Coupon codes are normalized (`trim` and `uppercase` e.g. `" save100 "` $\to$ `"SAVE100"`).

`CouponService.validateCoupon()` checks:
- Active state & Date Range (`startsAt` $\le$ `now` $\le$ `endsAt`).
- Store Isolation (`storeId`).
- Minimum Order Purchase Amount (`minPurchase`).
- Maximum Discount Cap (`maxDiscount`).
- Global Usage Limits (`usageLimit`).
- Per-Customer Usage Limits (`perCustomerLimit`).

---

## 4. Combo Bundle Engine (`ComboService`)
Combo bundles allow grouping multiple products (e.g. Bread x2 + Butter x1 + Jam x1) into a single special price (e.g. ₹199).
- Inventory integration: Purchasing a combo bundle decrements physical inventory balances of the underlying individual `ComboItem` products via `InventoryService.decreaseStock()`.

---

## 5. Coupon Redemption Tracking & Atomicity
Coupon redemptions are recorded in `CouponUsage` atomically inside `prisma.$transaction` during `POSService.completeSale()`. If a transaction fails or rolls back, coupon redemptions are not consumed.

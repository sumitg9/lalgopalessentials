# Rewards & Loyalty System Architecture

## 1. Overview
The Rewards & Loyalty module provides a store-isolated, ledger-based loyalty engine (`LoyaltyService`) integrated with POS, Orders, Payments, Refunds, and Customer Management. It enables customers to earn points on net eligible sales amounts (e.g. ₹100 net spent = 1 point) and redeem points at POS checkouts (100 points = ₹10 discount).

---

## 2. Ledger-Based Loyalty Architecture
Every point balance modification creates an immutable `RewardTransaction` ledger entry:
- `EARN`: Points awarded for completed sales orders.
- `REDEEM`: Points redeemed for cart reward discounts.
- `ADJUSTMENT`: Staff manual credit/debit with mandatory audit reason.
- `REFUND_REVERSAL`: Points reversed due to order cancellation or refund.
- `EXPIRED`: Points expired due to validity policy.

The ledger is the authoritative audit trail. Cached aggregates (`pointsBalance`, `lifetimeEarned`, `lifetimeRedeemed`) in `RewardAccount` are updated transactionally in `prisma.$transaction`.

---

## 3. Point Earning Rules
- Earning formula: `calculateEarnedPoints(netEligibleAmount) = Math.floor(netEligibleAmount / 100) * tierMultiplier`.
- Net eligible amount excludes line item discounts and coupon codes (`Subtotal - Item Discounts - Coupon Discounts`).
- Idempotency guard: `earnPointsForOrder` checks if an `EARN` transaction for `orderId` already exists before awarding points.

---

## 4. Point Redemption Rules
- Redemption conversion: `100 points = ₹10 discount`.
- Minimum threshold: Minimum 100 points required per redemption.
- Maximum discount cap: Reward discount cannot exceed net payable order total.
- Commited atomically inside `prisma.$transaction` during POS sale completion.

---

## 5. Reversals & Refund Integration
Refunding an order automatically triggers a `REFUND_REVERSAL` transaction entry deducting the corresponding points awarded for that order.

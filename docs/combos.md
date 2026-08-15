# Combo Pricing & Bundle Offers Architecture

## 1. Overview
The Combo Pricing & Bundle Offers module provides a flexible bundle engine (`ComboEngine`) integrated with POS, Inventory, Orders, and Promotions. It supports Fixed Price Bundles (e.g. Bread + Butter = ₹100), Quantity Discounts (e.g. 2 Soft Drinks + 1 Chips = ₹150), Family Pack Bundles (e.g. 2 Rice + 1 Dal + 1 Oil = ₹999), Multi-Buy Discounts (e.g. Buy 3 for ₹100), and Buy X Get Y Free offers (e.g. Buy 2 Get 1 Free).

---

## 2. Supported Bundle Types (`ComboType`)
- `FIXED_BUNDLE`: Group of specific products sold together at a fixed special bundle price (e.g., Bread + Butter = ₹100).
- `QUANTITY_DISCOUNT`: Group of items sold together at a quantity-based bundle discount price.
- `BUY_X_GET_Y`: Buy `X` units of a product and get `Y` units free (e.g., Buy 2 Get 1 Free).
- `MULTI_BUY`: Buy any `N` specified items for a fixed bundle price (e.g., Buy 3 for ₹100).

---

## 3. Automatic POS Cart Matching
As products are added or scanned in the POS terminal (`/pos`), `ComboEngine.evaluateCartCombos()` automatically scans active store combo rules, matches cart item combinations, and computes instant combo savings without requiring cashiers to manually enter codes.

---

## 4. Component-Level Inventory Decrementing & Stock Guards
- **Inventory Decrementing**: Selling a combo bundle decrements the physical stock balances of each underlying individual component (`ComboItem`) proportionally using `InventoryService.decreaseStock()`.
- **Stock Availability Guard**: `ComboEngine.validateComboStockAvailability()` checks that every component item in a combo bundle has sufficient available inventory before allowing checkout.

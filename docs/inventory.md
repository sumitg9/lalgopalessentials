# Phase 5 — Inventory Management Architecture Documentation

## 1. Overview & Core Philosophy
The Inventory Management Module provides centralized stock balance tracking (Physical On Hand, Reserved, Available), an immutable stock movement ledger, a decimal-safe Weighted Average Cost engine, atomic database transactions, concurrency safety, negative stock enforcement, decimal quantity validation, low/out-of-stock notification engines, and multi-store RBAC isolation.

---

## 2. Critical Architectural Principle: Product vs. Inventory Separation
- **PRODUCT** answers: *"What is this item?"* (Title, SKU, Category, Brand, Unit, MRP, Selling Price).
- **INVENTORY** answers: *"How many do we have in Store X?"* (Physical On Hand, Reserved Stock, Available Stock, Weighted Average Cost).

Inventory references `storeId`, `productId`, and optional `variantId`.

---

## 3. Centralized Inventory Mutation Rule (NO DIRECT MUTATIONS)
> [!CAUTION]
> No future module (POS, Purchase, Orders, Returns, Supplier Inward) may execute direct database writes on `Inventory` or `InventoryTransaction` (`prisma.inventory.update(...)`).
> All stock updates **MUST** invoke `InventoryService.increaseStock()`, `decreaseStock()`, `reserveStock()`, or `releaseStock()`.

---

## 4. Stock Definitions & Calculations

### Physical On Hand (`quantity`)
Actual physical stock count owned by the store.

### Reserved Stock (`reservedQuantity`)
Stock allocated to pending customer orders awaiting pickup or dispatch.

### Available Stock (`availableQuantity`)
Stock available for new sales:
$$\text{availableQuantity} = \text{quantity} - \text{reservedQuantity}$$

---

## 5. Immutable Stock Ledger & Movement Types
Every stock-changing operation creates an immutable row in `inventory_transactions`. Historical stock movements are **NEVER edited or deleted**. Corrections write adjusting entries (`ADJUSTMENT_IN` / `ADJUSTMENT_OUT`), ensuring an auditable trail.

| Movement Type | Direction | Trigger / Context |
|---|---|---|
| `OPENING_STOCK` | Inward (+) | Initial store inventory initialization |
| `PURCHASE` | Inward (+) | Supplier PO receipt inward |
| `SALE` | Outward (-) | POS cashier sale completion |
| `SALE_RETURN` | Inward (+) | Customer item return |
| `PURCHASE_RETURN` | Outward (-) | Return to supplier |
| `ADJUSTMENT` | Flexible (+/-) | Physical audit stock count correction |
| `MANUAL_INCREASE` | Inward (+) | Manual stock addition |
| `MANUAL_DECREASE` | Outward (-) | Manual stock deduction |
| `DAMAGE` | Outward (-) | Damaged goods clearance |
| `EXPIRY` | Outward (-) | Expired stock removal |
| `LOSS` | Outward (-) | Theft or unexplained shrink |
| `TRANSFER_OUT` | Outward (-) | Inter-store outward dispatch |
| `TRANSFER_IN` | Inward (+) | Inter-store inward receipt |

---

## 6. Weighted Average Cost Valuation Engine
Inventory valuation is calculated dynamically using **Weighted Average Costing** with Prisma `Decimal` precision (avoiding JavaScript floating-point errors):

$$\text{New WAC} = \frac{(\text{Current Qty} \times \text{Current WAC}) + (\text{Incoming Qty} \times \text{Incoming Unit Cost})}{\text{Current Qty} + \text{Incoming Qty}}$$

Total Store Valuation = $\sum (\text{Physical On Hand} \times \text{Weighted Average Cost})$.

---

## 7. Concurrency Safety & Negative Stock Guards
- **Atomic Transactions**: All balance updates, ledger records, and audit logs execute inside `prisma.$transaction`.
- **Negative Stock Policy**: If `product.allowNegativeStock === false`, stock decreases that result in `quantity < 0` throw an `Insufficient Stock` exception.
- **Decimal Quantity Validation**: If `unit.decimalAllowed === false`, fractional quantities (e.g., `1.5 PCS`) are rejected.

---

## 8. Stock Status Rules
- **OUT_OF_STOCK**: $\text{available} \le 0$
- **CRITICAL**: $0 < \text{available} < \text{minimumStock}$
- **LOW_STOCK**: $\text{minimumStock} \le \text{available} \le \text{reorderQuantity}$
- **IN_STOCK**: $\text{available} > \text{reorderQuantity}$

---

## 9. Integration Contracts for Future Modules

### Future POS Integration Contract
```typescript
// POS checkout completes:
await InventoryService.decreaseStock(
  storeId,
  cashierUserId,
  productId,
  soldQuantity,
  "SALE",
  variantId,
  `POS Sale Receipt #${orderNumber}`,
  undefined,
  "POS_ORDER",
  orderId
);
```

### Future Purchase Integration Contract
```typescript
// PO stock received:
await InventoryService.increaseStock(
  storeId,
  receivingUserId,
  productId,
  receivedQuantity,
  poUnitCost,
  "PURCHASE",
  variantId,
  `Purchase Order #${poNumber} Receipt`,
  undefined,
  "PURCHASE_ORDER",
  poId
);
```

### Future Order Reservation Contract
```typescript
// Web order placed (reserves stock):
await InventoryService.reserveStock(storeId, productId, orderQuantity, variantId);

// Order cancelled (releases reservation):
await InventoryService.releaseStock(storeId, productId, orderQuantity, variantId);
```

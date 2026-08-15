# Lalgopal Essentials - Database Architecture & Schema Documentation (Phase 1)

This document provides a technical reference for the production-ready PostgreSQL database architecture powering the **Lalgopal Essentials Departmental Store POS and Store Management System**.

---

## 📐 Entity Overview & Schema Blueprint

The database contains **30+ normalized entities** grouped into 9 core business subsystems.

```mermaid
erDiagram
    Store ||--o{ UserStore : "has"
    Store ||--o{ Product : "owns"
    Store ||--o{ Category : "organizes"
    Store ||--o{ Inventory : "tracks"
    Store ||--o{ Order : "processes"
    Store ||--o{ Customer : "registers"
    Store ||--o{ Supplier : "manages"

    User ||--o{ UserRole : "assigned"
    Role ||--o{ RolePermission : "contains"
    User ||--o{ UserStore : "accesses"

    Category ||--o{ Category : "parent/children"
    Category ||--o{ Product : "contains"
    Brand ||--o{ Product : "manufactures"
    Unit ||--o{ Product : "measures"

    Product ||--o{ ProductVariant : "has"
    Product ||--o{ Barcode : "scanned_by"
    Product ||--o{ Inventory : "stock_level"

    Order ||--o{ OrderItem : "contains"
    Order ||--o{ Payment : "settled_by"
    Order ||--o{ Return : "returned_by"
    Customer ||--o{ Order : "places"
    Customer ||--o{ RewardAccount : "owns"
```

---

## 🏢 1. Multi-Store Architecture

Although initial operation targets a single departmental store, all business domain entities incorporate a required `storeId` foreign key referencing the `stores` table:
- **Entities with `storeId`**: `Category`, `Brand`, `Unit`, `Product`, `Barcode`, `Inventory`, `InventoryTransaction`, `Customer`, `CustomerGroup`, `LoyaltyTier`, `Supplier`, `Purchase`, `Order`, `Payment`, `Return`, `Refund`, `Coupon`, `Discount`, `Promotion`, `Combo`, `Tax`, `Notification`, `AuditLog`, `Feature`, `StoreSetting`.
- **Multi-Store Mapping**: Multi-store user permissions are linked through `UserStore` join table with `isDefault` flags.

---

## 💰 2. Mandatory Financial Precision Rules

- **Zero Floating Points for Currency**: All monetary fields (`purchasePrice`, `sellingPrice`, `mrp`, `subtotal`, `discount`, `tax`, `total`, `paidAmount`, `dueAmount`, `refundAmount`, `averageCost`, `unitCost`, `unitPrice`) strictly use PostgreSQL `NUMERIC(12,2)` / Prisma `Decimal`.
- **Decimal Math Engine**: All financial arithmetic must execute through [`src/lib/money.ts`](file:///c:/Users/sumit/Downloads/Projects/lalgopalessentials/src/lib/money.ts) functions (`addMoney`, `subtractMoney`, `multiplyMoney`, `calculateTaxAmount`, `calculatePercentageDiscount`, `roundMoney`).

---

## 🔄 3. Core Business Transaction Flows

### 🛒 A. POS Order Checkout Flow
1. **Snapshots**: Product name, SKU, and barcode are snapshotted inside `OrderItem` records (`productNameSnapshot`, `skuSnapshot`, `barcodeSnapshot`) so future catalog edits never mutate past financial receipts.
2. **Transaction Boundary**: Inside `prisma.$transaction()`:
   - Create `Order` record.
   - Create `OrderItem` records.
   - Create `Payment` record(s).
   - Deduct `Inventory.quantity`.
   - Insert `InventoryTransaction` ledger entry with type `SALE`.
   - Calculate and credit `RewardTransaction` points to customer's `RewardAccount`.
   - Record `CouponUsage` if applicable.

### 📦 B. Inventory Movement Flow
- **Audit Ledger Enforcement**: Direct, un-audited updates to `Inventory.quantity` are prohibited.
- **`InventoryTransaction` Ledger**: Every stock change creates a historical transaction record with `type` (e.g. `OPENING_STOCK`, `PURCHASE`, `SALE`, `SALE_RETURN`, `PURCHASE_RETURN`, `ADJUSTMENT`, `DAMAGE`, `EXPIRY`, `TRANSFER_IN`, `TRANSFER_OUT`, `STOCK_CORRECTION`), recording `previousQuantity`, `quantity`, `newQuantity`, `unitCost`, and `createdById`.

### 🚚 C. Purchase Inward Flow
1. Create `Purchase` record with supplier metadata.
2. Create `PurchaseItem` records.
3. Update `Inventory.quantity` and recalculate `Inventory.averageCost`.
4. Insert `InventoryTransaction` entries with type `PURCHASE`.

### 🔄 D. Return & Refund Flow
1. Partial returns supported through `Return` and `ReturnItem` linked to specific `Order` and `OrderItem` IDs.
2. Generate `Refund` payment record.
3. Restock inventory with `InventoryTransaction` type `SALE_RETURN`.
4. Issue `RewardTransaction` with type `REFUND_REVERSAL`.

---

## 🚩 4. Database-Backed Feature Flags & Settings

- **`features` Table**: Stores module toggles per store (`storeId` nullable for global defaults). Keys map directly to TypeScript feature registry.
- **`store_settings` Table**: Key-value store (`storeId`, `key`, `value`, `type`) for dynamic store configuration (tax rates, invoice prefixes, receipt formats) without requiring schema alterations.

---

## 🛡️ 5. Database Safety & Integrity Principles

1. **Password Hashing**: Passwords stored exclusively as SHA-256 / bcrypt hashes (`passwordHash`). Plain-text strictly forbidden.
2. **Soft Deletion**: `Product` and `Customer` tables feature `deletedAt` timestamps for reversible soft deletes.
3. **Financial Immutability**: Financial transactions (`Order`, `Payment`, `Purchase`, `Return`, `InventoryTransaction`, `AuditLog`) CANNOT be soft-deleted or modified retroactively.

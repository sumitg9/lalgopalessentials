# Customer Management Module Architecture

## 1. Overview
The Customer Management module provides a store-aware repository for retail and business customer profiles, contacts, saved addresses, internal operational notes, and financial lifetime spend metrics. It seamlessly integrates with Point of Sale (POS) terminal checkouts, Orders history, and Refunds.

---

## 2. Customer Code & Sequence Strategy
Every customer profile is assigned a unique, human-readable customer code:
- Format: `CUS-000001`, `CUS-000002`
- Uniqueness: Enforced via `@@unique([storeId, customerCode])` index in Prisma schema.

---

## 3. Phone Normalization & Duplicate Protection
To prevent accidental duplicate customer creation due to formatting differences:
- `normalizePhoneNumber(rawPhone, countryPrefix)` strips non-numeric formatting and converts Indian formats (`9832728228`, `09832728228`, `+91 98327 28228`, `919832728228`) into a unified `+919832728228` format.
- `CustomerService.createCustomer()` verifies server-side if a matching phone or email already exists and warns cashiers before saving.

---

## 4. Walk-In Customer Strategy
Retail POS checkouts default to `Walk-in Customer` (`customerId = null` or shared walk-in profile) without polluting the database with hundreds of redundant anonymous customer records.

---

## 5. Customer Status & Blocked Restrictions
Customers support three controlled status states:
- `ACTIVE`: Normal operating profile.
- `INACTIVE`: Soft-deactivated profile.
- `BLOCKED`: Restricted profile. Selection for new POS transactions or sales order checkouts is rejected server-side.

---

## 6. Financial Spend Analytics & Refund Accounting
- **Gross Lifetime Spend**: Sum of completed sales order grand totals (`Order.total`).
- **Total Refunded**: Sum of processed refund amounts (`Return.refundAmount`).
- **Net Lifetime Spend**: `Math.max(0, Gross Lifetime Spend - Total Refunded)`.
- **Average Order Value (AOV)**: `Net Lifetime Spend / Valid Completed Orders Count`.

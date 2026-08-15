# Orders & Payments Domain Architecture

## 1. Overview
The Orders & Payments module is the central transaction authority of the Departmental Store POS and Store Management application. It unifies Point of Sale (POS) checkouts, future online store orders, phone orders, and manual sales into a single, authoritative `Order` domain model.

---

## 2. Order Lifecycle State Machine
Orders follow a strict server-validated state machine:

```text
DRAFT
  ↓
PENDING
  ↓
COMPLETED ───> VOIDED (via pos.void audit reversal)
  │
  ├───────> PARTIALLY_REFUNDED (via RefundService)
  │
  └───────> REFUNDED (via RefundService)
```

- **COMPLETED Sales Cannot Be Directly Deleted**: Completed sales require controlled Voiding (with mandatory reason) or Refund processing via `RefundService`.

---

## 3. Order Item Historical Snapshots
Line items preserve immutable snapshots at the exact moment of transaction finalization:
- `productNameSnapshot`
- `skuSnapshot`
- `barcodeSnapshot`
- `quantity`
- `unitPrice`
- `mrp`
- `discount`
- `taxRate`
- `taxAmount`
- `total`

Subsequent changes to the Product catalog or pricing will never corrupt historical sales order records.

---

## 4. Refund Engine (`RefundService`)
The `RefundService` handles partial and full refunds:
1. Computes `refundableAmount = totalPaid - alreadyRefunded`.
2. Validates server-side that `requestedRefund <= refundableAmount`.
3. Creates `Return` and `Refund` payment records atomically in `prisma.$transaction`.
4. Restocks sellable returned goods to inventory via `InventoryService.increaseStock(storeId, userId, productId, qty, "SALE_RETURN", ...)`.
5. Logs security audit events in `AuditLog`.

---

## 5. Multi-Source & Multi-Channel Support
Orders support:
- `source`: `POS`, `ONLINE`, `PHONE`, `MANUAL`, `OTHER`
- `channel`: `IN_STORE`, `ONLINE`, `DELIVERY`, `PICKUP`

This architecture allows future phases (e.g. E-Commerce Website, Mobile App, WhatsApp Ordering) to plug cleanly into `OrderService.createOrder()` without rewriting the underlying business logic.

# Phase 13.5: Authoritative Inventory Costing, Purchase Batches, FIFO & COGS

## 1. Executive Summary & Objective

In a fast-moving departmental retail environment (such as grocery, FMCG, and loose staples like rice, dal, and oil), purchase costs fluctuate dynamically from one purchase lot to another.

Overwriting a product's base purchase cost whenever a new invoice arrives leads to catastrophic financial distortion:
- Past sales are falsely re-evaluated against new costs.
- Profit and loss reports become unpredictable.
- Stock valuation cannot reflect the actual cash paid for currently on-hand batches.

Phase 13.5 introduces an authoritative, non-destructive **Inventory Costing Engine** supporting:
1. **Traceable Purchase Batches (`InventoryBatch`)**
2. **Strict FIFO Stock Depletion (`InventoryCostingService.consumeFIFO()`)**
3. **Exact Historical Cost of Goods Sold (`OrderItem.cogs` & `OrderItemBatchAllocation`)**
4. **Moving Weighted Average Cost & Last Purchase Cost Calculation**
5. **Real-Time Stock Valuation based on active remaining batches**
6. **Order Cancellation & Return Batch Restoration**

---

## 2. Mathematical Models & Cost Formulas

### 2.1 FIFO Consumption Example
Suppose a product **Basmati Rice (1kg)** is purchased in two batches:
- **Purchase Batch #1**: 100 kg @ ₹50/kg = ₹5,000
- **Purchase Batch #2**: 100 kg @ ₹52/kg = ₹5,200

When a customer or POS sale of **120 kg** occurs:
1. Deplete Batch #1 completely: $100 \text{ kg} \times ₹50 = ₹5,000$ (Batch #1 remaining = 0 kg)
2. Deplete Batch #2 partially: $20 \text{ kg} \times ₹52 = ₹1,040$ (Batch #2 remaining = 80 kg)
3. Total Line COGS = $₹5,000 + ₹1,040 = ₹6,040$
4. Effective Unit Cost = $₹6,040 / 120 = ₹50.333$
5. Remaining Stock on Hand = 80 kg @ ₹52/kg (Total Inventory Value = ₹4,160)

### 2.2 Moving Weighted Average Cost
$$\text{Average Cost} = \frac{\sum (\text{Batch.quantityRemaining} \times \text{Batch.unitCost})}{\sum \text{Batch.quantityRemaining}}$$

### 2.3 Gross Profit & Margin
$$\text{Gross Profit} = \text{Order Item Total (Net Sales)} - \text{OrderItem.cogs}$$
$$\text{Gross Margin \%} = \left(\frac{\text{Gross Profit}}{\text{Net Sales}}\right) \times 100$$

---

## 3. Database Architecture

```prisma
model InventoryBatch {
  id                String    @id @default(cuid())
  storeId           String
  productId         String
  variantId         String?
  purchaseId        String?
  purchaseItemId    String?
  supplierId        String?
  batchNumber       String?
  quantityReceived  Decimal   @default(0.000)
  quantityRemaining Decimal   @default(0.000)
  unitCost          Decimal   @default(0.00)
  totalCost         Decimal   @default(0.00)
  receivedAt        DateTime  @default(now())
  expiryDate        DateTime?
  sourceType        String    @default("PURCHASE")
  notes             String?
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt

  store        Store                      @relation(fields: [storeId], references: [id], onDelete: Cascade)
  product      Product                    @relation(fields: [productId], references: [id], onDelete: Cascade)
  variant      ProductVariant?            @relation(fields: [variantId], references: [id], onDelete: SetNull)
  purchase     Purchase?                  @relation(fields: [purchaseId], references: [id], onDelete: SetNull)
  purchaseItem PurchaseItem?              @relation(fields: [purchaseItemId], references: [id], onDelete: SetNull)
  supplier     Supplier?                  @relation(fields: [supplierId], references: [id], onDelete: SetNull)
  allocations  OrderItemBatchAllocation[]

  @@index([storeId])
  @@index([productId])
  @@index([storeId, productId, quantityRemaining])
  @@index([productId, receivedAt])
  @@map("inventory_batches")
}

model OrderItemBatchAllocation {
  id               String   @id @default(cuid())
  orderItemId      String
  inventoryBatchId String
  quantity         Decimal
  unitCost         Decimal
  totalCost        Decimal
  createdAt        DateTime @default(now())

  orderItem      OrderItem      @relation(fields: [orderItemId], references: [id], onDelete: Cascade)
  inventoryBatch InventoryBatch @relation(fields: [inventoryBatchId], references: [id], onDelete: Restrict)

  @@index([orderItemId])
  @@index([inventoryBatchId])
  @@map("order_item_batch_allocations")
}
```

---

## 4. Single Unified Costing Engine

Both **POS Checkout** and **Customer Portal Online Checkout** invoke the single authoritative service:
```typescript
import { InventoryCostingService } from "@/modules/inventory/services/inventory-costing.service";

// Inside transaction
const fifoResult = await InventoryCostingService.consumeFIFO(
  {
    storeId: actualStoreId,
    productId: item.productId,
    quantity: item.quantity,
    orderItemId: orderItem.id,
  },
  tx
);

// OrderItem stores permanently:
// orderItem.cogs = fifoResult.totalCOGS
// orderItem.unitCost = fifoResult.averageUnitCost
// orderItem.grossProfit = lineTotal - fifoResult.totalCOGS
```

---

## 5. Order Cancellation & Stock Restoration

When an order is cancelled:
1. `InventoryCostingService.restoreBatch({ orderItemId, reason }, tx)` is invoked.
2. For each allocation in `OrderItemBatchAllocation`, the quantity is returned to the exact originating `InventoryBatch.quantityRemaining`.
3. The moving weighted average cost of remaining stock is recalculated automatically.

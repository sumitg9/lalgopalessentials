# Phase 6 — Barcode System Infrastructure Architecture Documentation

## 1. Overview & Core Philosophy
The Barcode System Infrastructure provides centralized exact index barcode resolution (`BarcodeService.resolveBarcode`), EAN-13 / EAN-8 / UPC-A mathematical checksum validation, collision-free internal barcode generation, USB/Bluetooth HID hardware barcode scanner buffers, browser camera scanning, label sheet printing, bulk CSV/Excel import/export, and store-isolated RBAC authorization.

---

## 2. Core Architectural Rules

### Rule 1: Centralized Resolution Entry Point
All barcode lookups across the application (future POS checkout, Inventory scanning, PO receiving) **MUST** invoke:
```typescript
BarcodeService.resolveBarcode(code: string, storeId: string, source: "hardware" | "camera" | "manual")
```
No future module may write raw `SELECT * FROM barcodes` SQL queries for normal business operations.

### Rule 2: Unified Scan Result Contract (`BarcodeScanResult`)
Both hardware HID scanners and browser camera scanners produce the exact same `BarcodeScanResult` contract:
```typescript
interface BarcodeScanResult {
  code: string;
  source: "hardware" | "camera" | "manual";
  timestamp: string;
  status: "FOUND" | "NOT_FOUND" | "INACTIVE" | "INVALID";
  message?: string;
  product?: { id; name; sku; sellingPrice; purchasePrice; mrp; taxRate; unitName; categoryName; brandName };
  variant?: { id; name; sku; sellingPrice } | null;
  barcode?: { id; barcode; type; isPrimary; isActive };
  inventory?: { onHand; reserved; available; status };
}
```

### Rule 3: Performance-Optimized Exact Index Lookup
Exact index query on `@@unique([storeId, barcode])` guarantees zero-latency lookup during POS checkout without wildcard or full-table searches.

---

## 3. Supported Barcode Formats & Checksum Algorithms

| Format | Length | Digits / Characters | Checksum Algorithm |
|---|---|---|---|
| `EAN13` | 13 | Numeric (0-9) | Alternating position weights (x1, x3). Check digit = $(10 - (\text{sum} \bmod 10)) \bmod 10$ |
| `EAN8` | 8 | Numeric (0-9) | Alternating position weights (x3, x1). Check digit = $(10 - (\text{sum} \bmod 10)) \bmod 10$ |
| `UPC_A` | 12 | Numeric (0-9) | Alternating position weights (x3, x1). Check digit = $(10 - (\text{sum} \bmod 10)) \bmod 10$ |
| `CODE128` | 2-50 | Alphanumeric | Variable length |
| `CODE39` | Variable | Alphanumeric | Standard character set validation |
| `INTERNAL` | Variable | Alphanumeric | Prefix `200` series + sequence + check digit |
| `QR_CODE` | Variable | UTF-8 String | 2D QR Code |

---

## 4. Hardware HID Scanner & Camera Scanner Integration

### Global Hardware HID Scanner Hook (`useBarcodeScanner`)
Listens to rapid keypresses on `window` (buffer timeout 50ms, `Enter`/`Tab` terminator). Protects active form input elements (`input`, `textarea`, `select`) from key interception.

### Browser Camera Scanner (`CameraBarcodeScanner`)
Displays camera viewport reticle overlay, handles browser camera permission denial gracefully, and resolves scanned barcodes via `BarcodeService.resolveBarcode`.

---

## 5. Barcode Label Printing Engine
`BarcodePrintService` generates customizable label sheets for browser printing (`window.print()`).
Supported preset sizes:
- **Small**: 38 mm x 25 mm
- **Medium**: 50 mm x 30 mm
- **Large**: 75 mm x 50 mm
- **Custom**

---

## 6. Integration Contract for Future POS Module (Phase 7)

```typescript
// POS Cashier Scans Item at Checkout:
const result = await BarcodeService.resolveBarcode(scannedCode, storeId, "hardware");

if (result.status === "FOUND" && result.product) {
  // Add item to POS cart with live pricing and available stock check:
  posCart.addItem({
    productId: result.product.id,
    variantId: result.variant?.id,
    title: result.product.name,
    sku: result.product.sku,
    unitPrice: result.product.sellingPrice,
    taxRate: result.product.taxRate,
    availableStock: result.inventory?.available || 0,
  });
} else if (result.status === "INACTIVE") {
  alert("This barcode is currently inactive and cannot be billed.");
} else {
  alert(`Barcode "${scannedCode}" not found.`);
}
```

import { calculateLineItemTotals, calculateCartTotals } from "../src/modules/pos/utils/pos-calculator";
import { TaxService } from "../src/modules/pos/services/tax.service";
import { PaymentService } from "../src/modules/pos/services/payment.service";
import { userHasPermission } from "../src/lib/auth-guards";
import { UserSession } from "../src/types";

async function runPOSTests() {
  console.log("🧪 Running Phase 7 Point of Sale (POS) Test Suite...\n");

  let passedTests = 0;
  let totalTests = 0;

  function assert(condition: boolean, testName: string) {
    totalTests++;
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passedTests++;
    } else {
      console.error(`  ❌ FAIL: ${testName}`);
      throw new Error(`Test failed: ${testName}`);
    }
  }

  // 1. Line Item Monetary Calculator Tests
  console.log("1. Line Item Monetary Calculator Tests:");
  // 2 units @ ₹350 = ₹700 gross. Discount ₹20/unit = ₹40 discount. Net ₹660. Tax 5% = ₹33. Total = ₹693
  const line = calculateLineItemTotals(350, 2, 20, 5);
  assert(line.grossSubtotal.toNumber() === 700, "Gross subtotal is 700");
  assert(line.lineDiscount.toNumber() === 40, "Line discount is 40");
  assert(line.netSubtotal.toNumber() === 660, "Net subtotal is 660");
  assert(line.lineTax.toNumber() === 33, "Line tax is 33");
  assert(line.lineTotal.toNumber() === 693, "Line total is 693");

  // 2. Cart Aggregation & Round-Off Calculator Tests
  console.log("\n2. Cart Aggregation & Round-Off Calculator Tests:");
  const mockCartItems = [
    {
      productId: "prod_1",
      productName: "Rice 5kg",
      sku: "SKU-GRC-001",
      unitName: "PACK",
      decimalAllowed: false,
      quantity: 2,
      unitPrice: 350,
      mrp: 400,
      taxRate: 5,
      lineDiscount: 20,
      lineTax: 33,
      lineTotal: 693,
      availableStock: 50,
      allowNegativeStock: false,
    },
  ];

  const cartTotals = calculateCartTotals(mockCartItems, 10);
  assert(cartTotals.subtotal === 700, "Cart subtotal is 700");
  assert(cartTotals.itemDiscountTotal === 40, "Item discount total is 40");
  assert(cartTotals.cartDiscount === 10, "Cart discount is 10");
  assert(cartTotals.totalDiscount === 50, "Total discount is 50");
  assert(cartTotals.cgstTotal === cartTotals.sgstTotal, "Intrastate GST split 50% CGST & 50% SGST");
  assert(cartTotals.grandTotal > 0, "Grand total computed successfully");

  // 3. Tax Engine & GST Breakdown Tests
  console.log("\n3. Tax Engine & GST Breakdown Tests:");
  const gst = TaxService.calculateGSTBreakdown(100, false);
  assert(gst.cgst === 50 && gst.sgst === 50 && gst.igst === 0, "Intrastate GST split is 50 CGST / 50 SGST");

  const gstInterstate = TaxService.calculateGSTBreakdown(100, true);
  assert(gstInterstate.igst === 100 && gstInterstate.cgst === 0, "Interstate GST is 100 IGST");

  const parsedTax = TaxService.parsePriceWithTax(105, 5, true);
  assert(Math.round(parsedTax.basePrice) === 100, "Tax-inclusive price base price extracted as 100");
  assert(Math.round(parsedTax.taxAmount) === 5, "Tax-inclusive tax amount extracted as 5");

  // 4. Payment Validator & Change Calculation Tests
  console.log("\n4. Payment Validator & Change Calculation Tests:");
  const exactCash = PaymentService.validatePayments(786, [{ method: "CASH", amount: 786 }]);
  assert(exactCash.isValid === true && exactCash.changeAmount === 0, "Exact cash payment valid with 0 change");

  const excessCash = PaymentService.validatePayments(786, [{ method: "CASH", amount: 1000 }]);
  assert(excessCash.isValid === true && excessCash.changeAmount === 214, "Excess cash payment valid with ₹214 change");

  const insufficientCash = PaymentService.validatePayments(786, [{ method: "CASH", amount: 500 }]);
  assert(insufficientCash.isValid === false, "Insufficient cash payment correctly rejected");

  const splitPay = PaymentService.validatePayments(1000, [
    { method: "CASH", amount: 400 },
    { method: "CARD", amount: 600 },
  ]);
  assert(splitPay.isValid === true && splitPay.totalPaid === 1000, "Split payment (₹400 Cash + ₹600 Card) valid");

  // 5. RBAC POS Permission Checks
  console.log("\n5. RBAC POS Permission Checks:");
  const cashierSession: UserSession = {
    id: "usr_cashier",
    name: "Cashier Dave",
    email: "cashier@lalgopal.com",
    storeId: "store_delhi_01",
    roles: ["CASHIER"],
    permissions: ["pos.view", "pos.sell", "pos.payment"],
    isSuperAdmin: false,
    isActive: true,
  };

  assert(userHasPermission(cashierSession, "pos.sell") === true, "Cashier allowed pos.sell");
  assert(userHasPermission(cashierSession, "pos.payment") === true, "Cashier allowed pos.payment");
  assert(userHasPermission(cashierSession, "pos.void") === false, "Cashier denied pos.void");
  assert(userHasPermission(cashierSession, "pos.close_register") === false, "Cashier denied pos.close_register");

  console.log(`\n🎉 All ${passedTests}/${totalTests} Phase 7 POS Tests PASSED Successfully!\n`);
}

runPOSTests().catch((err) => {
  console.error("❌ POS Test Suite Execution Failed:", err);
  process.exit(1);
});

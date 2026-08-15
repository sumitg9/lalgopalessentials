import { Prisma } from "@prisma/client";
import { POSCartItem, POSCartTotals } from "@/types/pos.types";

/**
 * Calculates line-level monetary values using Decimal precision.
 * If enableGst is false, tax calculation is zeroed out.
 */
export function calculateLineItemTotals(
  unitPrice: number,
  quantity: number,
  discount: number = 0,
  taxRate: number = 0,
  enableGst: boolean = true
): {
  grossSubtotal: Prisma.Decimal;
  lineDiscount: Prisma.Decimal;
  netSubtotal: Prisma.Decimal;
  lineTax: Prisma.Decimal;
  lineTotal: Prisma.Decimal;
} {
  const priceDec = new Prisma.Decimal(unitPrice || 0);
  const qtyDec = new Prisma.Decimal(quantity || 0);
  const discDec = new Prisma.Decimal(discount || 0);
  const effectiveTaxRate = enableGst ? (taxRate || 0) : 0;
  const taxRateDec = new Prisma.Decimal(effectiveTaxRate);

  const grossSubtotal = priceDec.mul(qtyDec);
  const lineDiscount = discDec.mul(qtyDec);
  const netSubtotal = grossSubtotal.sub(lineDiscount);

  // Line Tax = Net Subtotal * (TaxRate / 100) if GST billing is enabled
  const lineTax = enableGst ? netSubtotal.mul(taxRateDec.div(100)) : new Prisma.Decimal(0);
  const lineTotal = netSubtotal.add(lineTax);

  return {
    grossSubtotal,
    lineDiscount,
    netSubtotal,
    lineTax,
    lineTotal,
  };
}

/**
 * Calculates complete aggregated cart totals with round-off using Decimal precision.
 * Supports enabling/disabling GST billing.
 */
export function calculateCartTotals(
  items: POSCartItem[],
  cartDiscount: number = 0,
  enableGst: boolean = true,
  enableRoundOff: boolean = true
): POSCartTotals {
  let subtotalDec = new Prisma.Decimal(0);
  let itemDiscountDec = new Prisma.Decimal(0);
  let taxTotalDec = new Prisma.Decimal(0);

  items.forEach((item) => {
    const line = calculateLineItemTotals(item.unitPrice, item.quantity, item.lineDiscount, item.taxRate, enableGst);
    subtotalDec = subtotalDec.add(line.grossSubtotal);
    itemDiscountDec = itemDiscountDec.add(line.lineDiscount);
    taxTotalDec = taxTotalDec.add(line.lineTax);
  });

  const cartDiscountDec = new Prisma.Decimal(cartDiscount || 0);
  const totalDiscountDec = itemDiscountDec.add(cartDiscountDec);

  const netBeforeTax = subtotalDec.sub(totalDiscountDec);
  const rawTotalDec = netBeforeTax.add(taxTotalDec);

  // Round-off calculation
  let roundOffDec = new Prisma.Decimal(0);
  let grandTotalDec = rawTotalDec;

  if (enableRoundOff) {
    const roundedInt = Math.round(rawTotalDec.toNumber());
    roundOffDec = new Prisma.Decimal(roundedInt).sub(rawTotalDec);
    grandTotalDec = new Prisma.Decimal(roundedInt);
  }

  // GST Breakdown (50% CGST, 50% SGST for intrastate retail sales)
  const halfTax = enableGst ? taxTotalDec.div(2) : new Prisma.Decimal(0);

  return {
    subtotal: subtotalDec.toNumber(),
    itemDiscountTotal: itemDiscountDec.toNumber(),
    cartDiscount: cartDiscountDec.toNumber(),
    totalDiscount: totalDiscountDec.toNumber(),
    taxTotal: enableGst ? taxTotalDec.toNumber() : 0,
    cgstTotal: enableGst ? halfTax.toNumber() : 0,
    sgstTotal: enableGst ? halfTax.toNumber() : 0,
    igstTotal: 0,
    roundOff: roundOffDec.toNumber(),
    grandTotal: Math.max(0, grandTotalDec.toNumber()),
  };
}

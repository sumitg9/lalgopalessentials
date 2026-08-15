import { Prisma } from "@prisma/client";

export class TaxService {
  /**
   * Calculates GST breakdown (CGST, SGST, IGST) for a total tax amount.
   */
  static calculateGSTBreakdown(taxAmount: number, isInterstate: boolean = false): {
    cgst: number;
    sgst: number;
    igst: number;
  } {
    const taxDec = new Prisma.Decimal(taxAmount || 0);

    if (isInterstate) {
      return {
        cgst: 0,
        sgst: 0,
        igst: taxDec.toNumber(),
      };
    }

    const half = taxDec.div(2);
    return {
      cgst: half.toNumber(),
      sgst: half.toNumber(),
      igst: 0,
    };
  }

  /**
   * Extracts net base price and tax amount from tax-inclusive or tax-exclusive selling price.
   */
  static parsePriceWithTax(
    sellingPrice: number,
    taxRate: number,
    isTaxInclusive: boolean = true
  ): {
    basePrice: number;
    taxAmount: number;
  } {
    const priceDec = new Prisma.Decimal(sellingPrice || 0);
    const rateDec = new Prisma.Decimal(taxRate || 0);

    if (isTaxInclusive && rateDec.gt(0)) {
      // Base Price = SellingPrice / (1 + TaxRate/100)
      const divisor = new Prisma.Decimal(1).add(rateDec.div(100));
      const basePriceDec = priceDec.div(divisor);
      const taxAmountDec = priceDec.sub(basePriceDec);

      return {
        basePrice: basePriceDec.toNumber(),
        taxAmount: taxAmountDec.toNumber(),
      };
    }

    const taxAmountDec = priceDec.mul(rateDec.div(100));
    return {
      basePrice: priceDec.toNumber(),
      taxAmount: taxAmountDec.toNumber(),
    };
  }
}

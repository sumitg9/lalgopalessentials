import { Prisma } from "@prisma/client";

/**
 * Financial Precision & Decimal Arithmetic Utility for Lalgopal POS.
 * Uses Prisma.Decimal to prevent JavaScript floating-point errors.
 */

export type DecimalValue = number | string | Prisma.Decimal;

/**
 * Converts any numeric input into a strict Prisma.Decimal.
 */
export function toDecimal(val: DecimalValue): Prisma.Decimal {
  if (val instanceof Prisma.Decimal) return val;
  return new Prisma.Decimal(val);
}

/**
 * Adds two monetary amounts cleanly.
 */
export function addMoney(a: DecimalValue, b: DecimalValue): Prisma.Decimal {
  return toDecimal(a).add(toDecimal(b));
}

/**
 * Subtracts monetary amount `b` from `a`.
 */
export function subtractMoney(a: DecimalValue, b: DecimalValue): Prisma.Decimal {
  return toDecimal(a).sub(toDecimal(b));
}

/**
 * Multiplies a monetary amount by a factor (e.g. quantity).
 */
export function multiplyMoney(amount: DecimalValue, factor: DecimalValue): Prisma.Decimal {
  return toDecimal(amount).mul(toDecimal(factor));
}

/**
 * Divides a monetary amount by a divisor.
 */
export function divideMoney(amount: DecimalValue, divisor: DecimalValue): Prisma.Decimal {
  return toDecimal(amount).div(toDecimal(divisor));
}

/**
 * Calculates tax amount given a taxable base amount and percentage rate.
 * Formula: Tax = Base * (TaxRate / 100)
 */
export function calculateTaxAmount(baseAmount: DecimalValue, taxRatePercentage: DecimalValue): Prisma.Decimal {
  const base = toDecimal(baseAmount);
  const rate = toDecimal(taxRatePercentage);
  return base.mul(rate).div(100).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}

/**
 * Calculates discount amount based on percentage.
 */
export function calculatePercentageDiscount(baseAmount: DecimalValue, discountPercentage: DecimalValue): Prisma.Decimal {
  const base = toDecimal(baseAmount);
  const rate = toDecimal(discountPercentage);
  return base.mul(rate).div(100).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}

/**
 * Rounds monetary value to 2 decimal places using standard banker's/half-up rounding.
 */
export function roundMoney(amount: DecimalValue): Prisma.Decimal {
  return toDecimal(amount).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}

/**
 * Formats Prisma.Decimal to string currency (e.g. "₹48,250.00").
 */
export function formatDecimalCurrency(amount: DecimalValue, symbol: string = "₹"): string {
  const dec = toDecimal(amount).toFixed(2);
  const [integerPart, decimalPart] = dec.split(".");
  const formattedInteger = new Intl.NumberFormat("en-IN").format(parseInt(integerPart, 10));
  return `${symbol}${formattedInteger}.${decimalPart}`;
}

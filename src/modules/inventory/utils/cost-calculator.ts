import { Prisma } from "@prisma/client";

/**
 * Decimal-safe Weighted Average Cost Calculator.
 *
 * Formula:
 * New Avg Cost = ((Existing Quantity * Existing Avg Cost) + (Incoming Quantity * Incoming Cost)) / (Total New Quantity)
 */
export function calculateWeightedAverageCost(
  existingQuantity: number | Prisma.Decimal,
  existingAverageCost: number | Prisma.Decimal,
  incomingQuantity: number | Prisma.Decimal,
  incomingUnitCost: number | Prisma.Decimal
): Prisma.Decimal {
  const currentQty = new Prisma.Decimal(existingQuantity.toString());
  const currentCost = new Prisma.Decimal(existingAverageCost.toString());
  const newQty = new Prisma.Decimal(incomingQuantity.toString());
  const newCost = new Prisma.Decimal(incomingUnitCost.toString());

  // If no incoming stock or cost is 0, retain current cost
  if (newQty.lessThanOrEqualTo(0)) {
    return currentCost;
  }

  // If current stock was 0 or negative, set cost to incoming unit cost
  if (currentQty.lessThanOrEqualTo(0)) {
    return newCost;
  }

  const existingTotalValue = currentQty.mul(currentCost);
  const incomingTotalValue = newQty.mul(newCost);
  const totalQuantity = currentQty.add(newQty);

  if (totalQuantity.isZero()) {
    return newCost;
  }

  const totalValue = existingTotalValue.add(incomingTotalValue);
  return totalValue.div(totalQuantity).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}

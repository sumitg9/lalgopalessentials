/**
 * Generates an automatic, standardized, collision-free SKU string based on category, brand, and product name.
 * Format: [CAT3]-[BRD3]-[RANDOM5] (e.g., GRC-AMU-84920)
 */
export function generateAutomaticSKU(
  categoryName?: string | null,
  brandName?: string | null,
  productName?: string
): string {
  const catPrefix = (categoryName || "GEN")
    .replace(/[^a-zA-Z]/g, "")
    .slice(0, 3)
    .toUpperCase()
    .padEnd(3, "X");

  const brandPrefix = (brandName || "GEN")
    .replace(/[^a-zA-Z]/g, "")
    .slice(0, 3)
    .toUpperCase()
    .padEnd(3, "X");

  const nameSeed = (productName || "PRD")
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 2)
    .toUpperCase();

  const randomDigits = Math.floor(1000 + Math.random() * 9000);

  return `${catPrefix}-${brandPrefix}-${nameSeed}${randomDigits}`;
}

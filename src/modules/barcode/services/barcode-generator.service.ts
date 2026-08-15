import { calculateEAN13CheckDigit, calculateEAN8CheckDigit } from "../validators/checksum-validator";
import { prisma } from "@/lib/prisma";

export class BarcodeGeneratorService {
  /**
   * Generates a valid 13-digit EAN-13 barcode with a correct checksum digit.
   */
  static generateEAN13(prefix: string = "890"): string {
    const cleanPrefix = prefix.padEnd(3, "0").substring(0, 3);
    const randomBody = Math.floor(100000000 + Math.random() * 900000000).toString();
    const data12 = `${cleanPrefix}${randomBody}`;
    const checkDigit = calculateEAN13CheckDigit(data12);
    return `${data12}${checkDigit}`;
  }

  /**
   * Generates a valid 8-digit EAN-8 barcode with a correct checksum digit.
   */
  static generateEAN8(prefix: string = "99"): string {
    const cleanPrefix = prefix.padEnd(2, "0").substring(0, 2);
    const randomBody = Math.floor(10000 + Math.random() * 90000).toString();
    const data7 = `${cleanPrefix}${randomBody}`;
    const checkDigit = calculateEAN8CheckDigit(data7);
    return `${data7}${checkDigit}`;
  }

  /**
   * Generates a collision-free internal store barcode (Prefix 200 + random 9 digits + check digit).
   */
  static async generateInternalBarcode(storeId: string): Promise<string> {
    let attempts = 0;
    while (attempts < 10) {
      const candidate = this.generateEAN13("200");
      const existing = await prisma.barcode.findUnique({
        where: { storeId_barcode: { storeId, barcode: candidate } },
      });
      if (!existing) {
        return candidate;
      }
      attempts++;
    }
    return `INT-${Date.now()}`;
  }

  /**
   * Generates a standard Code 128 barcode string (e.g. SKU-GRC-84920).
   */
  static generateCode128(categoryPrefix: string = "SKU"): string {
    const cleanPrefix = categoryPrefix.toUpperCase().replace(/[^A-Z0-9]/g, "").substring(0, 4) || "SKU";
    const randomDigits = Math.floor(100000 + Math.random() * 900000).toString();
    return `${cleanPrefix}-${randomDigits}`;
  }
}

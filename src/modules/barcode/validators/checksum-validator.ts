import { BarcodeType } from "@/types/prisma-enums";

/**
 * Calculates EAN-13 check digit for a 12-digit numeric string.
 */
export function calculateEAN13CheckDigit(data12: string): number {
  if (!/^\d{12}$/.test(data12)) {
    throw new Error("EAN-13 check digit calculation requires exactly 12 numeric digits");
  }

  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const digit = parseInt(data12[i], 10);
    sum += i % 2 === 0 ? digit : digit * 3;
  }

  const remainder = sum % 10;
  return remainder === 0 ? 0 : 10 - remainder;
}

/**
 * Validates complete 13-digit EAN-13 barcode format and checksum digit.
 */
export function validateEAN13(code: string): boolean {
  if (!/^\d{13}$/.test(code)) return false;
  const dataPart = code.substring(0, 12);
  const expectedCheckDigit = calculateEAN13CheckDigit(dataPart);
  const actualCheckDigit = parseInt(code[12], 10);
  return expectedCheckDigit === actualCheckDigit;
}

/**
 * Calculates EAN-8 check digit for a 7-digit numeric string.
 */
export function calculateEAN8CheckDigit(data7: string): number {
  if (!/^\d{7}$/.test(data7)) {
    throw new Error("EAN-8 check digit calculation requires exactly 7 numeric digits");
  }

  let sum = 0;
  for (let i = 0; i < 7; i++) {
    const digit = parseInt(data7[i], 10);
    sum += i % 2 === 0 ? digit * 3 : digit;
  }

  const remainder = sum % 10;
  return remainder === 0 ? 0 : 10 - remainder;
}

/**
 * Validates complete 8-digit EAN-8 barcode format and checksum digit.
 */
export function validateEAN8(code: string): boolean {
  if (!/^\d{8}$/.test(code)) return false;
  const dataPart = code.substring(0, 7);
  const expectedCheckDigit = calculateEAN8CheckDigit(dataPart);
  const actualCheckDigit = parseInt(code[7], 10);
  return expectedCheckDigit === actualCheckDigit;
}

/**
 * Calculates UPC-A check digit for an 11-digit numeric string.
 */
export function calculateUPCACheckDigit(data11: string): number {
  if (!/^\d{11}$/.test(data11)) {
    throw new Error("UPC-A check digit calculation requires exactly 11 numeric digits");
  }

  let sum = 0;
  for (let i = 0; i < 11; i++) {
    const digit = parseInt(data11[i], 10);
    sum += i % 2 === 0 ? digit * 3 : digit;
  }

  const remainder = sum % 10;
  return remainder === 0 ? 0 : 10 - remainder;
}

/**
 * Validates complete 12-digit UPC-A barcode format and checksum digit.
 */
export function validateUPCA(code: string): boolean {
  if (!/^\d{12}$/.test(code)) return false;
  const dataPart = code.substring(0, 11);
  const expectedCheckDigit = calculateUPCACheckDigit(dataPart);
  const actualCheckDigit = parseInt(code[11], 10);
  return expectedCheckDigit === actualCheckDigit;
}

/**
 * Comprehensive format and check-digit validator for supported barcode types.
 */
export function validateBarcode(code: string, type: BarcodeType): {
  isValid: boolean;
  message?: string;
} {
  if (!code || !code.trim()) {
    return { isValid: false, message: "Barcode string cannot be empty" };
  }

  const trimmed = code.trim();

  switch (type) {
    case "EAN13":
      if (!validateEAN13(trimmed)) {
        return { isValid: false, message: "Invalid EAN-13 barcode format or check digit" };
      }
      break;

    case "EAN8":
      if (!validateEAN8(trimmed)) {
        return { isValid: false, message: "Invalid EAN-8 barcode format or check digit" };
      }
      break;

    case "UPC_A":
      if (!validateUPCA(trimmed)) {
        return { isValid: false, message: "Invalid UPC-A barcode format or check digit" };
      }
      break;

    case "CODE128":
      if (trimmed.length < 2 || trimmed.length > 50) {
        return { isValid: false, message: "Code 128 barcode must be between 2 and 50 characters" };
      }
      break;

    case "CODE39":
      if (!/^[A-Z0-9\-\.\ \$\/\+\%]+$/i.test(trimmed)) {
        return { isValid: false, message: "Code 39 barcode contains invalid characters" };
      }
      break;

    case "INTERNAL":
      if (trimmed.length < 3) {
        return { isValid: false, message: "Internal store barcode must be at least 3 characters" };
      }
      break;

    case "QR_CODE":
    case "CUSTOM":
    default:
      if (trimmed.length < 1) {
        return { isValid: false, message: "Barcode content is too short" };
      }
      break;
  }

  return { isValid: true };
}

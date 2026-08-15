/**
 * Utility for normalizing phone numbers before storing and querying to prevent duplicate customer profiles.
 */
export function normalizePhoneNumber(rawPhone: string, defaultCountryCode: string = "+91"): string {
  if (!rawPhone) return "";

  // Remove all non-numeric characters except leading +
  let cleaned = rawPhone.trim().replace(/[^\d+]/g, "");

  if (!cleaned) return "";

  // If starts with +, return cleaned with +
  if (cleaned.startsWith("+")) {
    return cleaned;
  }

  // Handle Indian 10-digit / 11-digit / 12-digit formats
  if (defaultCountryCode === "+91") {
    // 09832728228 -> 9832728228
    if (cleaned.length === 11 && cleaned.startsWith("0")) {
      cleaned = cleaned.substring(1);
    }
    // 919832728228 -> 9832728228
    if (cleaned.length === 12 && cleaned.startsWith("91")) {
      cleaned = cleaned.substring(2);
    }
    // Standard 10 digit Indian number -> +919832728228
    if (cleaned.length === 10) {
      return `+91${cleaned}`;
    }
  }

  return `${defaultCountryCode}${cleaned}`;
}

/**
 * Formats normalized phone string for clean UI display (+91 98327 28228).
 */
export function formatPhoneDisplay(phone: string): string {
  if (!phone) return "—";
  const cleaned = phone.replace(/[^\d+]/g, "");

  if (cleaned.startsWith("+91") && cleaned.length === 13) {
    return `+91 ${cleaned.slice(3, 8)} ${cleaned.slice(8)}`;
  }

  return phone;
}

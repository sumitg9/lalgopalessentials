import bcrypt from "bcryptjs";
import crypto from "crypto";

/**
 * Secure Password Hashing & Verification Engine.
 * Uses bcrypt (12 salt rounds) with backward compatibility for legacy SHA-256 hashes.
 */

const SALT_ROUNDS = 12;

/**
 * Hashes a plain-text password using bcrypt.
 */
export async function hashPassword(password: string): Promise<string> {
  if (!password || password.trim().length === 0) {
    throw new Error("Password cannot be empty");
  }
  return await bcrypt.hash(password, SALT_ROUNDS);
}

/**
 * Verifies a plain-text password against a stored hash (supports bcrypt and SHA-256 legacy).
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  if (!password || !hash) return false;

  try {
    // 1. Standard bcrypt verification
    if (hash.startsWith("$2a$") || hash.startsWith("$2b$") || hash.startsWith("$2y$")) {
      return await bcrypt.compare(password, hash);
    }

    // 2. Legacy SHA-256 fallback comparison (from early seed scripts)
    const legacyHash = crypto.createHash("sha256").update(password).digest("hex");
    if (legacyHash === hash) {
      return true;
    }
    if (Buffer.from(legacyHash).length === Buffer.from(hash).length) {
      if (crypto.timingSafeEqual(Buffer.from(legacyHash), Buffer.from(hash))) {
        return true;
      }
    }
  } catch (_err) {
    return false;
  }

  return false;
}

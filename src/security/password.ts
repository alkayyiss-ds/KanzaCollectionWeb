import crypto from "node:crypto";
import bcrypt from "bcryptjs";

const BCRYPT_ROUNDS = 12;
const SCRYPT_KEYLEN = 64;

/**
 * Hashes a plaintext password using bcryptjs (cost factor 12).
 */
export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, BCRYPT_ROUNDS);
}

/**
 * Verifies a plaintext password against a bcrypt ($2*) or legacy scrypt (salt:hash) digest.
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  if (!password || !storedHash) return false;

  if (storedHash.startsWith("$2")) {
    return bcrypt.compareSync(password, storedHash);
  }

  // Legacy scrypt compatibility for accounts created before bcryptjs migration
  if (!storedHash.includes(":")) return false;
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;

  try {
    const keyBuf = Buffer.from(keyHex, "hex");
    const derivedBuf = crypto.scryptSync(password, salt, SCRYPT_KEYLEN);
    if (keyBuf.length !== derivedBuf.length) return false;
    return crypto.timingSafeEqual(keyBuf, derivedBuf);
  } catch {
    return false;
  }
}

/**
 * Hashes an activation token with SHA-256 before storing in the database.
 */
export function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

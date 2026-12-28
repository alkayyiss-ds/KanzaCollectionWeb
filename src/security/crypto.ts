import crypto from "node:crypto";

const globalForSecret = globalThis as unknown as {
  ephemeralSessionSecret?: string;
};

/**
 * Constant-time string comparison to prevent timing side-channel attacks.
 */
export function timingSafeEqualStrings(a: string, b: string): boolean {
  if (!a || !b) return false;
  const aBuf = Buffer.from(a, "utf8");
  const bBuf = Buffer.from(b, "utf8");
  if (aBuf.length !== bBuf.length) {
    // Compare against self to keep constant time regardless of length mismatch
    crypto.timingSafeEqual(aBuf, aBuf);
    return false;
  }
  return crypto.timingSafeEqual(aBuf, bBuf);
}

/**
 * Returns the HMAC secret used for signing order-access cookies.
 * Prefers SESSION_SECRET; falls back to an ephemeral runtime secret if unset.
 */
export function getSessionSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }

  // Derive from existing server-only secret if available so sessions survive dev restarts
  const fallbackSeed =
    process.env.TELEGRAM_WEBHOOK_SECRET ||
    process.env.MIDTRANS_SERVER_KEY ||
    process.env.DATABASE_URL;

  if (fallbackSeed) {
    return crypto
      .createHash("sha256")
      .update(`velora-session:${fallbackSeed}`)
      .digest("hex");
  }

  if (!globalForSecret.ephemeralSessionSecret) {
    globalForSecret.ephemeralSessionSecret = crypto.randomBytes(32).toString("hex");
  }
  return globalForSecret.ephemeralSessionSecret;
}

/**
 * Masks a phone number for safe UI display (e.g., 081234567890 -> 0812****7890).
 */
export function maskPhone(phone: string): string {
  const trimmed = phone.trim();
  if (trimmed.length <= 6) return "****";
  const prefix = trimmed.slice(0, 4);
  const suffix = trimmed.slice(-4);
  return `${prefix}****${suffix}`;
}

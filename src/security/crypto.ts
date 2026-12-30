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
 * Returns the HMAC secret used for signing order-access and user-session cookies.
 * Enforces key separation: refuses to derive session secrets from DATABASE_URL or payment keys.
 * Fails closed at production runtime when SESSION_SECRET / AUTH_SECRET is missing.
 */
export function getSessionSecret(): string {
  const configuredSession = process.env.SESSION_SECRET?.trim();
  if (configuredSession && configuredSession.length >= 16) {
    return configuredSession;
  }

  const configuredAuth = process.env.AUTH_SECRET?.trim();
  if (configuredAuth && configuredAuth.length >= 16) {
    return configuredAuth;
  }

  const isProdRuntime =
    process.env.NODE_ENV === "production" &&
    process.env.NEXT_PHASE !== "phase-production-build";

  if (isProdRuntime) {
    throw new Error(
      "SECURITY ERROR: SESSION_SECRET or AUTH_SECRET (min 16 chars, recommended 64 hex) must be configured in production."
    );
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

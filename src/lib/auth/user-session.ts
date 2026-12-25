import crypto from "node:crypto";
import { getSessionSecret, timingSafeEqualStrings } from "../security/crypto";

export const USER_SESSION_COOKIE = "velora_user";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

interface UserSessionPayload {
  readonly userId: string;
  readonly exp: number;
}

function signUserPayload(encoded: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(`user:${encoded}`)
    .digest("base64url");
}

export function createUserSessionToken(userId: string): string {
  const payload: UserSessionPayload = {
    userId,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = signUserPayload(encoded);
  return `${encoded}.${sig}`;
}

export function verifyUserSessionToken(
  token: string | undefined | null
): { readonly userId: string } | null {
  if (!token || !token.includes(".")) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  if (!encoded || !signature) return null;

  const expectedSig = signUserPayload(encoded);
  if (!timingSafeEqualStrings(signature, expectedSig)) {
    return null;
  }

  try {
    const decoded = Buffer.from(encoded, "base64url").toString("utf8");
    const parsed = JSON.parse(decoded) as Partial<UserSessionPayload>;
    if (
      typeof parsed.userId !== "string" ||
      !parsed.userId ||
      typeof parsed.exp !== "number" ||
      parsed.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return { userId: parsed.userId };
  } catch {
    return null;
  }
}

export function getUserSessionCookieOptions() {
  return {
    name: USER_SESSION_COOKIE,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}

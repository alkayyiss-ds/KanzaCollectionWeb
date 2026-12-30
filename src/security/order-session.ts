import crypto from "node:crypto";
import { getSessionSecret, timingSafeEqualStrings } from "./crypto";

export const ORDER_SESSION_COOKIE = "velora_orders";
const MAX_ORDERS_IN_COOKIE = 20;
const ORDER_NUMBER_REGEX = /^KNZ-[A-Z0-9-]{4,32}$/;

interface OrderSessionPayload {
  readonly orders: readonly string[];
  readonly iat: number;
}

function signPayload(encodedPayload: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(encodedPayload)
    .digest("base64url");
}

/**
 * Encodes and signs a list of order numbers into a tamper-proof cookie value.
 */
export function createOrderSessionToken(orderNumbers: readonly string[]): string {
  const uniqueValid = Array.from(
    new Set(orderNumbers.filter((n) => ORDER_NUMBER_REGEX.test(n)))
  ).slice(0, MAX_ORDERS_IN_COOKIE);

  const payload: OrderSessionPayload = {
    orders: uniqueValid,
    iat: Math.floor(Date.now() / 1000),
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = signPayload(encoded);
  return `${encoded}.${sig}`;
}

/**
 * Verifies a signed order session cookie and returns the authorized order numbers.
 */
export function verifyOrderSessionToken(token: string | undefined | null): string[] {
  if (!token || !token.includes(".")) return [];

  const parts = token.split(".");
  if (parts.length !== 2) return [];

  const [encoded, signature] = parts;
  if (!encoded || !signature) return [];

  const expectedSig = signPayload(encoded);
  if (!timingSafeEqualStrings(signature, expectedSig)) {
    return [];
  }

  try {
    const decoded = Buffer.from(encoded, "base64url").toString("utf8");
    const parsed = JSON.parse(decoded) as Partial<OrderSessionPayload>;
    if (!Array.isArray(parsed.orders)) return [];
    return parsed.orders.filter(
      (n): n is string => typeof n === "string" && ORDER_NUMBER_REGEX.test(n)
    );
  } catch {
    return [];
  }
}

/**
 * Appends a newly created order number to an existing verified token list.
 */
export function appendOrderToSessionToken(
  existingToken: string | undefined | null,
  newOrderNumber: string
): string {
  const current = verifyOrderSessionToken(existingToken);
  return createOrderSessionToken([newOrderNumber, ...current]);
}

export function getOrderSessionCookieOptions() {
  return {
    name: ORDER_SESSION_COOKIE,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  };
}

/**
 * Scopes checkout idempotency keys strictly by authenticated userId so
 * one buyer can never trigger or read another buyer's cached checkout result.
 */
export function buildScopedPaymentIdempotencyKey(
  userId: string,
  idempotencyKey: string
): string {
  return `${userId}:${idempotencyKey}`;
}

export function buildCheckoutIdempotencyCacheKey(
  userId: string,
  idempotencyKey: string
): string {
  return `checkout:idemp:${buildScopedPaymentIdempotencyKey(userId, idempotencyKey)}`;
}

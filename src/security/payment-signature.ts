import crypto from "crypto";

/**
 * Verifies Midtrans webhook SHA-512 signature:
 * sha512(order_id + status_code + gross_amount + server_key)
 */
export function verifyMidtransSignature(params: {
  readonly orderId: string;
  readonly statusCode: string;
  readonly grossAmount: string;
  readonly signatureKey: string;
  readonly serverKey: string;
}): boolean {
  if (!params.serverKey || !params.signatureKey) {
    return false;
  }

  const raw = `${params.orderId}${params.statusCode}${params.grossAmount}${params.serverKey}`;
  const expected = crypto.createHash("sha512").update(raw).digest("hex");

  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(params.signatureKey, "utf8");

  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

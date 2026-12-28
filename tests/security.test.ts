import { describe, expect, it } from "vitest";
import { maskPhone, timingSafeEqualStrings } from "../src/security/crypto";
import {
  appendOrderToSessionToken,
  createOrderSessionToken,
  verifyOrderSessionToken,
} from "../src/security/order-session";
import { checkRateLimit } from "../src/security/rate-limit";
import { verifyMidtransSignature } from "../src/security/payment-signature";
import { MidtransClient } from "../src/backend/integrations/midtrans.client";
import { COURIER_SHIPPING_RATES } from "../src/backend/services/checkout.service";

describe("Security Layer: Crypto & PII Masking", () => {
  it("compares strings in constant time and rejects mismatches or empties", () => {
    expect(timingSafeEqualStrings("secret-abc", "secret-abc")).toBe(true);
    expect(timingSafeEqualStrings("secret-abc", "secret-abd")).toBe(false);
    expect(timingSafeEqualStrings("secret-abc", "short")).toBe(false);
    expect(timingSafeEqualStrings("", "secret-abc")).toBe(false);
  });

  it("masks phone numbers to protect customer PII", () => {
    expect(maskPhone("081234567890")).toBe("0812****7890");
    expect(maskPhone("08123")).toBe("****");
  });
});

describe("Security Layer: Signed Order Session Cookies", () => {
  it("creates, appends, and verifies signed order tokens", () => {
    const token1 = createOrderSessionToken(["KNZ-AB12-CD34"]);
    expect(verifyOrderSessionToken(token1)).toEqual(["KNZ-AB12-CD34"]);

    const token2 = appendOrderToSessionToken(token1, "KNZ-EF56-GH78");
    expect(verifyOrderSessionToken(token2)).toEqual([
      "KNZ-EF56-GH78",
      "KNZ-AB12-CD34",
    ]);
  });

  it("rejects tampered or malformed order session tokens", () => {
    const valid = createOrderSessionToken(["KNZ-AB12-CD34"]);
    const [payload, sig] = valid.split(".");
    const tamperedSig = `${sig.slice(0, -1)}${sig.endsWith("A") ? "B" : "A"}`;

    expect(verifyOrderSessionToken(`${payload}.${tamperedSig}`)).toEqual([]);
    expect(verifyOrderSessionToken("invalid-token")).toEqual([]);
    expect(verifyOrderSessionToken(null)).toEqual([]);
  });

  it("filters out invalid order number formats", () => {
    const token = createOrderSessionToken(["KNZ-VALID1", "bad-order", "../etc"]);
    expect(verifyOrderSessionToken(token)).toEqual(["KNZ-VALID1"]);
  });
});

describe("Security Layer: Rate Limiter & Fail-Closed Signatures", () => {
  it("enforces rate limit thresholds", async () => {
    const key = `test-rl-${Date.now()}`;
    const r1 = await checkRateLimit(key, 2, 60);
    const r2 = await checkRateLimit(key, 2, 60);
    const r3 = await checkRateLimit(key, 2, 60);

    expect(r1.allowed).toBe(true);
    expect(r1.remaining).toBe(1);
    expect(r2.allowed).toBe(true);
    expect(r2.remaining).toBe(0);
    expect(r3.allowed).toBe(false);
    expect(r3.remaining).toBe(0);
  });

  it("fails closed on Midtrans signature when serverKey is empty", () => {
    expect(
      verifyMidtransSignature({
        orderId: "KNZ-1234",
        statusCode: "200",
        grossAmount: "100000",
        signatureKey: "anything",
        serverKey: "",
      })
    ).toBe(false);
  });

  it("rejects placeholder Midtrans server keys and validates courier rates", () => {
    const prev = process.env.MIDTRANS_SERVER_KEY;
    process.env.MIDTRANS_SERVER_KEY = "SB-Mid-server-xxxx";
    expect(MidtransClient.isConfigured()).toBe(false);

    process.env.MIDTRANS_SERVER_KEY = "SB-Mid-server-real_test_key_123456";
    expect(MidtransClient.isConfigured()).toBe(true);
    process.env.MIDTRANS_SERVER_KEY = prev;

    expect(COURIER_SHIPPING_RATES.JNE_REG).toBe(18000);
    expect(COURIER_SHIPPING_RATES.SICEPAT_REG).toBe(16000);
  });
});

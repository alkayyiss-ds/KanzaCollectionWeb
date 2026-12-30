import { describe, expect, it } from "vitest";
import {
  getSessionSecret,
  maskPhone,
  timingSafeEqualStrings,
} from "../src/security/crypto";
import {
  appendOrderToSessionToken,
  buildCheckoutIdempotencyCacheKey,
  buildScopedPaymentIdempotencyKey,
  createOrderSessionToken,
  verifyOrderSessionToken,
} from "../src/security/order-session";
import {
  getTrustedClientIp,
  isOriginHeaderAllowed,
  isPrivateRoutePath,
} from "../src/security/http-policy";
import { checkRateLimit } from "../src/security/rate-limit";
import { verifyMidtransSignature } from "../src/security/payment-signature";
import { MidtransClient } from "../src/backend/integrations/midtrans.client";
import { STORE_ORIGIN } from "../src/backend/integrations/rajaongkir.client";
import { computeZoneFallbackRates } from "../src/backend/services/shipping.service";
import { detectImageFormat } from "../src/security/image-validation";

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

  it("rejects placeholder Midtrans server keys and computes Situbondo shipping rates", () => {
    const prev = process.env.MIDTRANS_SERVER_KEY;
    process.env.MIDTRANS_SERVER_KEY = "SB-Mid-server-xxxx";
    expect(MidtransClient.isConfigured()).toBe(false);

    process.env.MIDTRANS_SERVER_KEY = "SB-Mid-server-real_test_key_123456";
    expect(MidtransClient.isConfigured()).toBe(true);
    process.env.MIDTRANS_SERVER_KEY = prev;

    expect(STORE_ORIGIN.postalCode).toBe("68312");
    const localRates = computeZoneFallbackRates({
      province: "Jawa Timur",
      city: "Kab. Situbondo",
      weightGrams: 700,
    });
    const jakartaRates = computeZoneFallbackRates({
      province: "DKI Jakarta",
      city: "Kota Jakarta Pusat",
      weightGrams: 1500,
    });
    expect(localRates[0].cost).toBeLessThan(jakartaRates[0].cost);
  });

  it("detects valid image magic bytes and rejects non-image payloads", () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const fakeHtml = Buffer.from("<html><body>bad</body></html>");

    expect(detectImageFormat(jpeg)).toEqual({ mime: "image/jpeg", ext: "jpg" });
    expect(detectImageFormat(png)).toEqual({ mime: "image/png", ext: "png" });
    expect(detectImageFormat(fakeHtml)).toBeNull();
  });
});

describe("Security Layer: Audit Remediations (Vercel + Cloudflare)", () => {
  it("isolates checkout idempotency cache and payment keys per userId", () => {
    const keyA = buildCheckoutIdempotencyCacheKey("user-A", "same-client-key-123");
    const keyB = buildCheckoutIdempotencyCacheKey("user-B", "same-client-key-123");
    expect(keyA).not.toBe(keyB);
    expect(keyA).toContain("user-A");

    expect(buildScopedPaymentIdempotencyKey("user-A", "k1")).not.toBe(
      buildScopedPaymentIdempotencyKey("user-B", "k1")
    );
  });

  it("extracts trusted edge/platform IP and rejects left-most XFF spoofing", () => {
    const vercelHeaders = new Headers({
      "x-vercel-forwarded-for": "203.0.113.5, 10.0.0.1",
      "x-forwarded-for": "1.2.3.4, 203.0.113.5",
    });
    expect(getTrustedClientIp(vercelHeaders)).toBe("203.0.113.5");

    const cfHeaders = new Headers({
      "cf-connecting-ip": "198.51.100.42",
      "x-forwarded-for": "9.9.9.9, 198.51.100.42",
    });
    expect(getTrustedClientIp(cfHeaders)).toBe("198.51.100.42");

    const xffOnly = new Headers({
      "x-forwarded-for": "spoofed.ip, 198.51.100.77",
    });
    expect(getTrustedClientIp(xffOnly)).toBe("198.51.100.77");
  });

  it("rejects cross-site mutating requests via Origin, Sec-Fetch-Site, and Referer", () => {
    expect(
      isOriginHeaderAllowed(
        new Headers({ host: "kanza.com", origin: "https://kanza.com" })
      )
    ).toBe(true);
    expect(
      isOriginHeaderAllowed(
        new Headers({ host: "kanza.com", origin: "https://evil.com" })
      )
    ).toBe(false);
    expect(
      isOriginHeaderAllowed(
        new Headers({ host: "kanza.com", origin: "not-a-url" })
      )
    ).toBe(false);
    expect(
      isOriginHeaderAllowed(
        new Headers({ host: "kanza.com", "sec-fetch-site": "cross-site" })
      )
    ).toBe(false);
    expect(
      isOriginHeaderAllowed(
        new Headers({ host: "kanza.com", referer: "https://evil.com/phish" })
      )
    ).toBe(false);
    expect(
      isOriginHeaderAllowed(
        new Headers({ host: "kanza.com", referer: "https://kanza.com/cart" })
      )
    ).toBe(true);
  });

  it("marks API and authenticated customer pages as private no-store", () => {
    expect(isPrivateRoutePath("/api/profile")).toBe(true);
    expect(isPrivateRoutePath("/api/search")).toBe(true);
    expect(isPrivateRoutePath("/profile")).toBe(true);
    expect(isPrivateRoutePath("/orders")).toBe(true);
    expect(isPrivateRoutePath("/cart")).toBe(true);
    expect(isPrivateRoutePath("/wishlist")).toBe(true);
    expect(isPrivateRoutePath("/")).toBe(false);
    expect(isPrivateRoutePath("/produk/gamis-noura")).toBe(false);
  });

  it("refuses to derive production session secret from DATABASE_URL or MIDTRANS_SERVER_KEY", () => {
    const prevNodeEnv = process.env.NODE_ENV;
    const prevPhase = process.env.NEXT_PHASE;
    const prevSession = process.env.SESSION_SECRET;
    const prevAuth = process.env.AUTH_SECRET;
    const prevDb = process.env.DATABASE_URL;

    try {
      (process.env as Record<string, string | undefined>).NODE_ENV = "production";
      delete process.env.NEXT_PHASE;
      delete process.env.SESSION_SECRET;
      delete process.env.AUTH_SECRET;
      process.env.DATABASE_URL = "postgresql://user:pass@localhost/db";

      expect(() => getSessionSecret()).toThrow(/SESSION_SECRET or AUTH_SECRET/);

      process.env.SESSION_SECRET = "a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6";
      expect(getSessionSecret()).toBe("a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6");
    } finally {
      (process.env as Record<string, string | undefined>).NODE_ENV = prevNodeEnv;
      if (prevPhase === undefined) delete process.env.NEXT_PHASE;
      else process.env.NEXT_PHASE = prevPhase;
      if (prevSession === undefined) delete process.env.SESSION_SECRET;
      else process.env.SESSION_SECRET = prevSession;
      if (prevAuth === undefined) delete process.env.AUTH_SECRET;
      else process.env.AUTH_SECRET = prevAuth;
      if (prevDb === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = prevDb;
    }
  });
});

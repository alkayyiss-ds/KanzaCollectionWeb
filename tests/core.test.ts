import crypto from "crypto";
import { describe, expect, it } from "vitest";
import {
  calculateOrderTotal,
  calculatePriceDisplay,
  formatRupiah,
} from "../src/domain/pricing/pricing.service";
import {
  calculatePaymentAdminFee,
  getPaymentMethodOption,
} from "../src/domain/pricing/payment-methods";
import {
  parsePriceInput,
  parseSizeAndStockInput,
  validatePromoAgainstOriginal,
} from "../src/domain/telegram/telegram.parser";
import { verifyMidtransSignature } from "../src/security/payment-signature";
import {
  advanceTelegramSession,
  clearTelegramSession,
  isAuthorizedTelegramUser,
  startOrAppendPhotoSession,
} from "../src/backend/telegram/telegram.session";

describe("Pricing & Order Calculations", () => {
  it("formats Rupiah cleanly", () => {
    expect(formatRupiah(175000)).toBe("Rp 175.000");
    expect(formatRupiah(-500)).toBe("Rp 0");
  });

  it("calculates discount percentage accurately", () => {
    const result = calculatePriceDisplay(250000, 175000);
    expect(result.hasDiscount).toBe(true);
    expect(result.effectivePrice).toBe(175000);
    expect(result.originalPrice).toBe(250000);
    expect(result.discountPercent).toBe(30);
  });

  it("ignores invalid promo price higher than original", () => {
    const result = calculatePriceDisplay(200000, 250000);
    expect(result.hasDiscount).toBe(false);
    expect(result.effectivePrice).toBe(200000);
  });

  it("computes authoritative server-side order total including admin fee", () => {
    const totals = calculateOrderTotal(
      [
        { unitPrice: 175000, quantity: 2 },
        { unitPrice: 100000, quantity: 1 },
      ],
      18000,
      20000,
      4000
    );
    expect(totals.subtotal).toBe(450000);
    expect(totals.adminFee).toBe(4000);
    expect(totals.totalAmount).toBe(452000);
  });

  it("calculates Midtrans admin fees deterministically per payment method", () => {
    expect(calculatePaymentAdminFee("QRIS", 100000)).toBe(700);
    expect(calculatePaymentAdminFee("VA", 100000)).toBe(4000);
    expect(calculatePaymentAdminFee("EWALLET", 100000)).toBe(2000);
    expect(calculatePaymentAdminFee("CARD", 100000)).toBe(4900);
    expect(calculatePaymentAdminFee("RETAIL", 100000)).toBe(5000);
    expect(calculatePaymentAdminFee("VA", 0)).toBe(0);
    expect(getPaymentMethodOption("unknown").code).toBe("VA");
  });
});

describe("Telegram Bot Parsers & Conversational Flow", () => {
  it("parses multi-size and single-size stock inputs", () => {
    expect(parseSizeAndStockInput("S:5, M:10, L:8")).toEqual([
      { size: "S", stock: 5 },
      { size: "M", stock: 10 },
      { size: "L", stock: 8 },
    ]);
    expect(parseSizeAndStockInput("xl, 12")).toEqual([{ size: "XL", stock: 12 }]);
  });

  it("parses Indonesian price strings and rejects promo > original", () => {
    expect(parsePriceInput("Rp 250.000")).toBe(250000);
    expect(parsePriceInput("sama")).toBe(0);
    expect(validatePromoAgainstOriginal(250000, 175000)).toBe(175000);
    expect(validatePromoAgainstOriginal(250000, 0)).toBeNull();
    expect(() => validatePromoAgainstOriginal(250000, 300000)).toThrow();
  });

  it("enforces telegram admin whitelist", () => {
    expect(isAuthorizedTelegramUser(12345, "12345, 67890")).toBe(true);
    expect(isAuthorizedTelegramUser(99999, "12345, 67890")).toBe(false);
  });

  it("walks through full Telegram product creation state machine", () => {
    const uid = "admin-test-1";
    clearTelegramSession(uid);

    const s1 = startOrAppendPhotoSession(uid, "file-1");
    expect(s1.photoFileIds).toHaveLength(1);

    const s2 = startOrAppendPhotoSession(uid, "file-2");
    expect(s2.photoFileIds).toHaveLength(2);

    const r1 = advanceTelegramSession(uid, "Kemeja Linen");
    expect(r1.session?.step).toBe("WAIT_BRAND");

    const r2 = advanceTelegramSession(uid, "Velora Store");
    expect(r2.session?.step).toBe("WAIT_DESCRIPTION");

    const rDesc = advanceTelegramSession(
      uid,
      "Kemeja linen katun premium adem nyaman dipakai sepanjang hari."
    );
    expect(rDesc.session?.step).toBe("WAIT_SIZE_STOCK");
    expect(rDesc.session?.description).toContain("linen katun premium");

    const r3 = advanceTelegramSession(uid, "M:10, L:8");
    expect(r3.session?.step).toBe("WAIT_ORIGINAL_PRICE");

    const r4 = advanceTelegramSession(uid, "250000");
    expect(r4.session?.step).toBe("WAIT_DISCOUNT_PRICE");

    const r5 = advanceTelegramSession(uid, "175000");
    expect(r5.session?.step).toBe("WAIT_CONFIRM");
    expect(r5.reply).toContain("Diskon 30%");

    const r6 = advanceTelegramSession(uid, "SIMPAN");
    expect(r6.completed).toBe(true);
    clearTelegramSession(uid);
  });
});

describe("Payment Gateway Security", () => {
  it("verifies valid Midtrans SHA-512 signature and rejects tampered ones", () => {
    const orderId = "VLR-123456";
    const statusCode = "200";
    const grossAmount = "193000.00";
    const serverKey = "SB-Mid-server-secret";
    const validSig = crypto
      .createHash("sha512")
      .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
      .digest("hex");

    expect(
      verifyMidtransSignature({
        orderId,
        statusCode,
        grossAmount,
        signatureKey: validSig,
        serverKey,
      })
    ).toBe(true);

    expect(
      verifyMidtransSignature({
        orderId,
        statusCode,
        grossAmount: "1000.00",
        signatureKey: validSig,
        serverKey,
      })
    ).toBe(false);
  });
});

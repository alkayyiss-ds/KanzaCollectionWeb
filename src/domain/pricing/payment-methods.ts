export const PAYMENT_METHOD_IDS = [
  "QRIS",
  "VA",
  "EWALLET",
  "CARD",
  "RETAIL",
] as const;

export type PaymentMethodCode = (typeof PAYMENT_METHOD_IDS)[number];

export interface PaymentMethodOption {
  readonly code: PaymentMethodCode;
  readonly label: string;
  readonly feeLabel: string;
  readonly enabledPayments: readonly string[];
}

export const PAYMENT_METHODS: readonly PaymentMethodOption[] = [
  {
    code: "QRIS",
    label: "QRIS (GoPay, OVO, DANA, ShopeePay, M-Banking)",
    feeLabel: "0,7%",
    enabledPayments: ["qris", "gopay", "shopeepay"],
  },
  {
    code: "VA",
    label: "Transfer Bank Virtual Account (BCA, BNI, BRI, Mandiri)",
    feeLabel: "Rp 4.000",
    enabledPayments: [
      "bca_va",
      "bni_va",
      "bri_va",
      "echannel",
      "permata_va",
      "other_va",
    ],
  },
  {
    code: "EWALLET",
    label: "E-Wallet (GoPay / ShopeePay)",
    feeLabel: "2%",
    enabledPayments: ["gopay", "shopeepay"],
  },
  {
    code: "CARD",
    label: "Kartu Kredit / Debit (Visa, Mastercard, JCB)",
    feeLabel: "2,9% + Rp 2.000",
    enabledPayments: ["credit_card"],
  },
  {
    code: "RETAIL",
    label: "Minimarket (Alfamart / Indomaret)",
    feeLabel: "Rp 5.000",
    enabledPayments: ["cstore"],
  },
];

export function getPaymentMethodOption(
  code?: string | null
): PaymentMethodOption {
  const normalized = (code ?? "").trim().toUpperCase();
  return (
    PAYMENT_METHODS.find((m) => m.code === normalized) ?? PAYMENT_METHODS[1]
  );
}

/**
 * Computes authoritative payment gateway admin fee in IDR on the server and UI.
 */
export function calculatePaymentAdminFee(
  method: PaymentMethodCode,
  baseAmount: number
): number {
  const safeBase = Math.max(0, Math.round(baseAmount));
  if (safeBase === 0) return 0;

  switch (method) {
    case "QRIS":
      return Math.round(safeBase * 0.007);
    case "VA":
      return 4000;
    case "EWALLET":
      return Math.round(safeBase * 0.02);
    case "CARD":
      return Math.round(safeBase * 0.029) + 2000;
    case "RETAIL":
      return 5000;
  }
}

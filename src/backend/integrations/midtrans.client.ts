export interface MidtransSnapItem {
  readonly id: string;
  readonly price: number;
  readonly quantity: number;
  readonly name: string;
}

export interface CreateSnapParams {
  readonly orderNumber: string;
  readonly totalAmount: number;
  readonly shippingCost: number;
  readonly adminFee?: number;
  readonly adminFeeLabel?: string;
  readonly enabledPayments?: readonly string[];
  readonly customerName: string;
  readonly customerPhone: string;
  readonly customerEmail?: string;
  readonly items: readonly MidtransSnapItem[];
  readonly finishUrl: string;
}

export interface MidtransSnapResponse {
  readonly token: string;
  readonly redirectUrl: string;
}

/**
 * Client for Midtrans Snap API (Sandbox & Production).
 */
export class MidtransClient {
  static isConfigured(): boolean {
    const key = process.env.MIDTRANS_SERVER_KEY?.trim() ?? "";
    return key.length >= 20 && !key.includes("xxxx");
  }

  static getPublicClientConfig(): {
    readonly clientKey: string;
    readonly isProduction: boolean;
  } {
    const rawKey = process.env.MIDTRANS_CLIENT_KEY?.trim() ?? "";
    const valid = rawKey.length >= 10 && !rawKey.includes("xxxx");
    return {
      clientKey: valid ? rawKey : "",
      isProduction: process.env.MIDTRANS_IS_PRODUCTION === "true",
    };
  }

  static getSnapBaseUrl(): string {
    return process.env.MIDTRANS_IS_PRODUCTION === "true"
      ? "https://app.midtrans.com/snap/v1/transactions"
      : "https://app.sandbox.midtrans.com/snap/v1/transactions";
  }

  static async createSnapTransaction(
    params: CreateSnapParams
  ): Promise<MidtransSnapResponse | null> {
    if (!this.isConfigured()) {
      return null;
    }

    const serverKey = process.env.MIDTRANS_SERVER_KEY!.trim();
    const authHeader = `Basic ${Buffer.from(`${serverKey}:`).toString("base64")}`;

    const snapItems = [
      ...params.items.map((item) => ({
        id: item.id.slice(0, 50),
        price: Math.round(item.price),
        quantity: item.quantity,
        name: item.name.slice(0, 50),
      })),
      {
        id: "SHIPPING",
        price: Math.round(params.shippingCost),
        quantity: 1,
        name: "Ongkos Kirim",
      },
      ...(params.adminFee && params.adminFee > 0
        ? [
            {
              id: "ADMIN_FEE",
              price: Math.round(params.adminFee),
              quantity: 1,
              name: (params.adminFeeLabel ?? "Biaya Admin Pembayaran").slice(0, 50),
            },
          ]
        : []),
    ];

    try {
      const response = await fetch(this.getSnapBaseUrl(), {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: authHeader,
        },
        body: JSON.stringify({
          transaction_details: {
            order_id: params.orderNumber,
            gross_amount: Math.round(params.totalAmount),
          },
          item_details: snapItems,
          customer_details: {
            first_name: params.customerName.slice(0, 64),
            phone: params.customerPhone.slice(0, 20),
            ...(params.customerEmail ? { email: params.customerEmail } : {}),
          },
          callbacks: {
            finish: params.finishUrl,
          },
          ...(params.enabledPayments && params.enabledPayments.length > 0
            ? { enabled_payments: [...params.enabledPayments] }
            : {}),
        }),
        signal: AbortSignal.timeout(10000),
      });

      if (!response.ok) {
        return null;
      }

      const data = (await response.json()) as {
        token?: string;
        redirect_url?: string;
      };
      if (!data.token || !data.redirect_url) {
        return null;
      }

      return {
        token: data.token,
        redirectUrl: data.redirect_url,
      };
    } catch {
      return null;
    }
  }
}

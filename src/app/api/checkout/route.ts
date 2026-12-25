import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { redisCache } from "@/lib/cache/redis";
import { PricingService } from "@/lib/pricing/pricing";
import { checkRateLimit } from "@/lib/security/rate-limit";
import {
  ORDER_SESSION_COOKIE,
  appendOrderToSessionToken,
  getOrderSessionCookieOptions,
} from "@/lib/security/order-session";
import {
  USER_SESSION_COOKIE,
  verifyUserSessionToken,
} from "@/lib/auth/user-session";

const checkoutSchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(2, "Nama penerima minimal 2 karakter")
    .max(100, "Nama penerima maksimal 100 karakter"),
  customerPhone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s()]{8,20}$/, "Nomor WhatsApp tidak valid"),
  shippingAddress: z
    .string()
    .trim()
    .min(10, "Alamat pengiriman terlalu singkat")
    .max(500, "Alamat pengiriman maksimal 500 karakter"),
  courierCode: z.string().trim().min(2).max(32),
  items: z
    .array(
      z.object({
        variantId: z.string().trim().min(1).max(64),
        quantity: z.number().int().positive().max(20),
      })
    )
    .min(1, "Keranjang tidak boleh kosong")
    .max(30, "Maksimal 30 jenis item per pesanan"),
});

const IDEMPOTENCY_KEY_REGEX = /^[a-zA-Z0-9_-]{8,128}$/;

interface CheckoutResponse {
  readonly orderNumber: string;
  readonly status: string;
  readonly totalAmount: number;
  readonly expiresInMinutes: number;
  readonly paymentUrl: string;
}

class CheckoutHttpError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string
  ) {
    super(message);
  }
}

export async function POST(request: NextRequest) {
  try {
    const userToken = request.cookies.get(USER_SESSION_COOKIE)?.value;
    const userSession = verifyUserSessionToken(userToken);
    if (!userSession) {
      return NextResponse.json(
        {
          error: "Silakan login ke akun Gmail Anda terlebih dahulu untuk membeli.",
          requiresLogin: true,
        },
        { status: 401 }
      );
    }

    const activeUser = await prisma.user.findUnique({
      where: { id: userSession.userId },
      select: { id: true, emailVerifiedAt: true },
    });
    if (!activeUser || !activeUser.emailVerifiedAt) {
      return NextResponse.json(
        {
          error: "Akun Anda belum aktif atau tidak ditemukan. Silakan login ulang.",
          requiresLogin: true,
        },
        { status: 401 }
      );
    }

    const clientIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      request.headers.get("x-real-ip") ??
      "unknown";
    const rl = await checkRateLimit(`checkout:${clientIp}`, 12, 60);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak percobaan checkout. Coba lagi sebentar." },
        { status: 429, headers: { "Retry-After": String(rl.resetInSeconds) } }
      );
    }

    const rawIdempKey = request.headers.get("Idempotency-Key")?.trim();
    const idempotencyKey =
      rawIdempKey && IDEMPOTENCY_KEY_REGEX.test(rawIdempKey) ? rawIdempKey : null;

    if (idempotencyKey) {
      const cached = await redisCache
        .getJson<CheckoutResponse>(`checkout:idemp:${idempotencyKey}`)
        .catch(() => null);
      if (cached) {
        return NextResponse.json(cached, { status: 200 });
      }
    }

    const body = await request.json().catch(() => null);
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data checkout tidak valid." },
        { status: 400 }
      );
    }

    const shippingCost = 18000;
    const orderNumber = `KNZ-${Date.now().toString(36).toUpperCase()}-${crypto
      .randomBytes(2)
      .toString("hex")
      .toUpperCase()}`;
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    const paymentUrl = `${appUrl}/orders?created=${encodeURIComponent(orderNumber)}`;

    const createdOrder = await prisma.$transaction(async (tx) => {
      const preparedItems: {
        variantId: string;
        productNameSnapshot: string;
        variantSnapshot: string;
        priceAtPurchase: number;
        quantity: number;
      }[] = [];

      for (const reqItem of parsed.data.items) {
        const variant = await tx.productVariant.findFirst({
          where: {
            OR: [{ id: reqItem.variantId }, { sku: reqItem.variantId }],
          },
          include: { product: true },
        });

        if (!variant) {
          throw new CheckoutHttpError(
            404,
            `Varian produk ${reqItem.variantId} tidak ditemukan.`
          );
        }

        // Atomic anti-overselling check: stock >= qty
        const decremented = await tx.productVariant.updateMany({
          where: {
            id: variant.id,
            stock: { gte: reqItem.quantity },
          },
          data: {
            stock: { decrement: reqItem.quantity },
          },
        });

        if (decremented.count === 0) {
          throw new CheckoutHttpError(
            409,
            `Maaf, stok ${variant.product.name} (${variant.size}) tidak mencukupi (tersisa ${variant.stock}).`
          );
        }

        const priceInfo = PricingService.calculateDisplay(
          variant.product.basePrice,
          variant.product.promoPrice
        );

        preparedItems.push({
          variantId: variant.id,
          productNameSnapshot: variant.product.name,
          variantSnapshot: `${variant.size} • ${variant.color}`,
          priceAtPurchase: priceInfo.effectivePrice,
          quantity: reqItem.quantity,
        });
      }

      const totals = PricingService.calculateOrderTotal(
        preparedItems.map((i) => ({
          unitPrice: i.priceAtPurchase,
          quantity: i.quantity,
        })),
        shippingCost,
        0
      );

      const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

      return tx.order.create({
        data: {
          orderNumber,
          userId: activeUser.id,
          guestName: parsed.data.customerName,
          guestPhone: parsed.data.customerPhone,
          shippingSnapshot: { address: parsed.data.shippingAddress },
          courierCode: parsed.data.courierCode,
          shippingCost,
          discountAmount: totals.discountAmount,
          totalAmount: totals.totalAmount,
          status: "PENDING",
          expiresAt,
          items: {
            create: preparedItems,
          },
          payment: {
            create: {
              provider: process.env.PAYMENT_PROVIDER ?? "QRIS_DEMO",
              paymentMethod: "QRIS",
              paymentUrl,
              idempotencyKey: idempotencyKey ?? crypto.randomUUID(),
              status: "PENDING",
            },
          },
        },
      });
    });

    const result: CheckoutResponse = {
      orderNumber: createdOrder.orderNumber,
      status: createdOrder.status,
      totalAmount: createdOrder.totalAmount,
      expiresInMinutes: 15,
      paymentUrl,
    };

    if (idempotencyKey) {
      await redisCache
        .setJson(`checkout:idemp:${idempotencyKey}`, result, 900)
        .catch(() => {});
    }

    const existingCookie = request.cookies.get(ORDER_SESSION_COOKIE)?.value;
    const nextCookieToken = appendOrderToSessionToken(
      existingCookie,
      createdOrder.orderNumber
    );

    const response = NextResponse.json(result, { status: 201 });
    response.cookies.set({
      ...getOrderSessionCookieOptions(),
      value: nextCookieToken,
    });
    return response;
  } catch (error) {
    if (error instanceof CheckoutHttpError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memproses checkout." },
      { status: 500 }
    );
  }
}

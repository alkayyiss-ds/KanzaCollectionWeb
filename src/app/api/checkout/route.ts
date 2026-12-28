import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/backend/db/prisma";
import {
  COURIER_SHIPPING_RATES,
  CheckoutService,
  CheckoutServiceError,
} from "@/backend/services/checkout.service";
import { checkRateLimit } from "@/security/rate-limit";
import {
  ORDER_SESSION_COOKIE,
  appendOrderToSessionToken,
  getOrderSessionCookieOptions,
} from "@/security/order-session";
import { getAuthenticatedUserId } from "@/security/auth";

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
  city: z.string().trim().max(80).optional(),
  province: z.string().trim().max(80).optional(),
  postalCode: z.string().trim().max(12).optional(),
  courierCode: z
    .string()
    .trim()
    .refine(
      (code) => Object.prototype.hasOwnProperty.call(COURIER_SHIPPING_RATES, code),
      "Kurir pengiriman tidak valid"
    ),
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

export async function POST(request: NextRequest) {
  try {
    const userId = await getAuthenticatedUserId();
    if (!userId) {
      return NextResponse.json(
        {
          error: "Silakan login ke akun Gmail Anda terlebih dahulu untuk membeli.",
          requiresLogin: true,
        },
        { status: 401 }
      );
    }

    const activeUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, emailVerifiedAt: true },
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
      request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ??
      request.headers.get("x-real-ip")?.trim() ??
      request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ??
      "unknown";
    const rl = await checkRateLimit(`checkout:${clientIp}:${userId}`, 12, 60);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak percobaan checkout. Coba lagi sebentar." },
        { status: 429, headers: { "Retry-After": String(rl.resetInSeconds) } }
      );
    }

    const rawIdempKey = request.headers.get("Idempotency-Key")?.trim();
    const idempotencyKey =
      rawIdempKey && IDEMPOTENCY_KEY_REGEX.test(rawIdempKey) ? rawIdempKey : null;

    const body = await request.json().catch(() => null);
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data checkout tidak valid." },
        { status: 400 }
      );
    }

    const { result, fromIdempotencyCache } = await CheckoutService.processCheckout({
      userId: activeUser.id,
      customerEmail: activeUser.email,
      customerName: parsed.data.customerName,
      customerPhone: parsed.data.customerPhone,
      shippingAddress: parsed.data.shippingAddress,
      city: parsed.data.city,
      province: parsed.data.province,
      postalCode: parsed.data.postalCode,
      courierCode: parsed.data.courierCode,
      items: parsed.data.items,
      idempotencyKey,
    });

    if (fromIdempotencyCache) {
      return NextResponse.json(result, { status: 200 });
    }

    const existingCookie = request.cookies.get(ORDER_SESSION_COOKIE)?.value;
    const nextCookieToken = appendOrderToSessionToken(
      existingCookie,
      result.orderNumber
    );

    const response = NextResponse.json(result, { status: 201 });
    response.cookies.set({
      ...getOrderSessionCookieOptions(),
      value: nextCookieToken,
    });
    return response;
  } catch (error) {
    if (error instanceof CheckoutServiceError) {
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

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/backend/db/prisma";
import { OrderService } from "@/backend/services/order.service";
import { getAuthenticatedUserId } from "@/security/auth";
import { checkRateLimit } from "@/security/rate-limit";

const orderNumberSchema = z
  .string()
  .trim()
  .regex(/^KNZ-[A-Z0-9-]{4,32}$/, "Nomor pesanan tidak valid.");

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ orderNumber: string }> }
) {
  try {
    const demoAllowed =
      process.env.ALLOW_DEMO_PAYMENT === "true" ||
      process.env.NODE_ENV !== "production";

    if (!demoAllowed) {
      return NextResponse.json(
        { error: "Konfirmasi manual dinonaktifkan. Gunakan payment gateway resmi." },
        { status: 403 }
      );
    }

    const clientIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      request.headers.get("x-real-ip") ??
      "unknown";
    const rl = await checkRateLimit(`order-pay:${clientIp}`, 15, 60);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak permintaan. Coba lagi sebentar." },
        { status: 429, headers: { "Retry-After": String(rl.resetInSeconds) } }
      );
    }

    const rawParams = await params;
    const parsedOrderNumber = orderNumberSchema.safeParse(rawParams.orderNumber);
    if (!parsedOrderNumber.success) {
      return NextResponse.json(
        { error: "Format nomor pesanan tidak valid." },
        { status: 400 }
      );
    }
    const orderNumber = parsedOrderNumber.data;

    const authUserId = await getAuthenticatedUserId();
    if (!authUserId) {
      return NextResponse.json(
        { error: "Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    const order = await prisma.order.findUnique({
      where: { orderNumber },
      include: { items: true, payment: true },
    });

    if (!order) {
      return NextResponse.json(
        { error: "Pesanan tidak ditemukan." },
        { status: 404 }
      );
    }

    if (order.userId !== authUserId) {
      return NextResponse.json(
        { error: "Anda tidak memiliki akses ke pesanan ini." },
        { status: 403 }
      );
    }

    if (order.status === "PAID") {
      return NextResponse.json({
        orderNumber: order.orderNumber,
        status: "PAID",
        alreadyPaid: true,
      });
    }

    if (order.status !== "PENDING") {
      return NextResponse.json(
        { error: `Pesanan berstatus ${order.status} dan tidak dapat dibayar.` },
        { status: 409 }
      );
    }

    if (order.expiresAt < new Date()) {
      return NextResponse.json(
        { error: "Batas waktu pembayaran pesanan telah habis." },
        { status: 410 }
      );
    }

    const settled = await OrderService.settlePayment(order.id, order);
    return NextResponse.json({
      orderNumber: order.orderNumber,
      status: "PAID",
      ...(!settled ? { alreadyPaid: true } : {}),
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal memproses konfirmasi pembayaran." },
      { status: 500 }
    );
  }
}

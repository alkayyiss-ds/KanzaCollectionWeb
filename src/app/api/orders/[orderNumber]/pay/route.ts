import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { syncPaidOrderToWorkspace } from "@/lib/integrations/google-workspace";
import {
  ORDER_SESSION_COOKIE,
  verifyOrderSessionToken,
} from "@/lib/security/order-session";
import {
  USER_SESSION_COOKIE,
  verifyUserSessionToken,
} from "@/lib/auth/user-session";
import { checkRateLimit } from "@/lib/security/rate-limit";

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

    // Authorization: caller must possess a valid signed order cookie OR own the order via user session
    const sessionToken = request.cookies.get(ORDER_SESSION_COOKIE)?.value;
    const authorizedOrders = verifyOrderSessionToken(sessionToken);
    const userSession = verifyUserSessionToken(
      request.cookies.get(USER_SESSION_COOKIE)?.value
    );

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

    const ownsByCookie = authorizedOrders.includes(orderNumber);
    const ownsByUser = Boolean(userSession && order.userId === userSession.userId);
    if (!ownsByCookie && !ownsByUser) {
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

    const paidAt = new Date();

    const updated = await prisma.$transaction(async (tx) => {
      const res = await tx.order.updateMany({
        where: { id: order.id, status: "PENDING" },
        data: { status: "PAID" },
      });
      if (res.count === 0) return false;

      await tx.payment.updateMany({
        where: { orderId: order.id },
        data: { status: "PAID", paidAt },
      });
      return true;
    });

    if (!updated) {
      return NextResponse.json({
        orderNumber: order.orderNumber,
        status: "PAID",
        alreadyPaid: true,
      });
    }

    const itemsSummary = order.items
      .map((i) => `${i.productNameSnapshot} (${i.variantSnapshot}) x${i.quantity}`)
      .join("; ");

    await syncPaidOrderToWorkspace({
      orderNumber: order.orderNumber,
      customerName: order.guestName,
      totalAmount: order.totalAmount,
      shippingCost: order.shippingCost,
      courierCode: order.courierCode,
      itemsSummary,
      paidAtIso: paidAt.toISOString(),
    }).catch(() => {});

    return NextResponse.json({
      orderNumber: order.orderNumber,
      status: "PAID",
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal memproses konfirmasi pembayaran." },
      { status: 500 }
    );
  }
}

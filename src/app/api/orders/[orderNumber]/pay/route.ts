import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { syncPaidOrderToWorkspace } from "@/lib/integrations/google-workspace";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ orderNumber: string }> }
) {
  try {
    const { orderNumber } = await params;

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

    if (order.status === "PAID") {
      return NextResponse.json({
        orderNumber: order.orderNumber,
        status: "PAID",
        alreadyPaid: true,
      });
    }

    const paidAt = new Date();

    await prisma.$transaction([
      prisma.order.update({
        where: { id: order.id },
        data: { status: "PAID" },
      }),
      prisma.payment.updateMany({
        where: { orderId: order.id },
        data: { status: "PAID", paidAt },
      }),
    ]);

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

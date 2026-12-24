import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { verifyMidtransSignature } from "@/lib/payment/payment-security";
import { syncPaidOrderToWorkspace } from "@/lib/integrations/google-workspace";

const paymentWebhookSchema = z.object({
  order_id: z.string().trim().min(1).max(64),
  status_code: z.string().trim().min(1).max(16),
  gross_amount: z.string().trim().min(1).max(32),
  signature_key: z.string().trim().min(1).max(256),
  transaction_status: z.string().trim().min(1).max(32),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = paymentWebhookSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid webhook payload" }, { status: 400 });
    }

    const serverKey = process.env.MIDTRANS_SERVER_KEY ?? "";
    const isValid = verifyMidtransSignature({
      orderId: parsed.data.order_id,
      statusCode: parsed.data.status_code,
      grossAmount: parsed.data.gross_amount,
      signatureKey: parsed.data.signature_key,
      serverKey,
    });

    if (!isValid) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    const order = await prisma.order.findUnique({
      where: { orderNumber: parsed.data.order_id },
      include: { items: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Zero-Trust Price check: webhook gross_amount must match authoritative DB totalAmount
    const grossAmountNum = Math.round(Number(parsed.data.gross_amount));
    if (!Number.isFinite(grossAmountNum) || grossAmountNum !== order.totalAmount) {
      return NextResponse.json({ error: "Amount mismatch" }, { status: 400 });
    }

    const txStatus = parsed.data.transaction_status;
    if (txStatus === "settlement" || txStatus === "capture") {
      if (order.status === "PAID") {
        return NextResponse.json({
          received: true,
          orderId: order.orderNumber,
          alreadyPaid: true,
        });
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

      if (updated) {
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
      }
    }

    return NextResponse.json({ received: true, orderId: order.orderNumber });
  } catch {
    return NextResponse.json({ error: "Webhook processing error" }, { status: 500 });
  }
}

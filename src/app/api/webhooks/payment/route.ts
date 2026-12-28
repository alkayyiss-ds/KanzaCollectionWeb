import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/backend/db/prisma";
import { OrderService } from "@/backend/services/order.service";
import { verifyMidtransSignature } from "@/security/payment-signature";

const paymentWebhookSchema = z.object({
  order_id: z.string().trim().min(1).max(64),
  status_code: z.string().trim().min(1).max(16),
  gross_amount: z.string().trim().min(1).max(32),
  signature_key: z.string().trim().min(1).max(256),
  transaction_status: z.string().trim().min(1).max(32),
  fraud_status: z.string().trim().max(32).optional(),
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

    const grossAmountNum = Math.round(Number(parsed.data.gross_amount));
    if (!Number.isFinite(grossAmountNum) || grossAmountNum !== order.totalAmount) {
      return NextResponse.json({ error: "Amount mismatch" }, { status: 400 });
    }

    const txStatus = parsed.data.transaction_status;
    const fraudStatus = parsed.data.fraud_status;

    if (
      (txStatus === "settlement" || txStatus === "capture") &&
      fraudStatus !== "challenge" &&
      fraudStatus !== "deny"
    ) {
      if (order.status === "PAID") {
        return NextResponse.json({
          received: true,
          orderId: order.orderNumber,
          alreadyPaid: true,
        });
      }

      await OrderService.settlePayment(order.id, order);
    } else if (
      txStatus === "expire" ||
      txStatus === "cancel" ||
      txStatus === "deny"
    ) {
      await OrderService.cancelAndRestockOrder(
        order.id,
        order.items,
        txStatus === "expire" ? "EXPIRED" : "FAILED"
      );
    }

    return NextResponse.json({ received: true, orderId: order.orderNumber });
  } catch {
    return NextResponse.json({ error: "Webhook processing error" }, { status: 500 });
  }
}

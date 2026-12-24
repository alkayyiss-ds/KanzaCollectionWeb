import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verifyMidtransSignature } from "@/lib/payment/payment-security";
import { syncPaidOrderToWorkspace } from "@/lib/integrations/google-workspace";

const paymentWebhookSchema = z.object({
  order_id: z.string().min(1),
  status_code: z.string().min(1),
  gross_amount: z.string().min(1),
  signature_key: z.string().min(1),
  transaction_status: z.string().min(1),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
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

    const txStatus = parsed.data.transaction_status;
    if (txStatus === "settlement" || txStatus === "capture") {
      // Trigger async Google Workspace sync (Sheets, Docs PDF, Gmail, GChat)
      await syncPaidOrderToWorkspace({
        orderNumber: parsed.data.order_id,
        customerName: "Verified Customer",
        totalAmount: Number(parsed.data.gross_amount),
        shippingCost: 18000,
        courierCode: "JNE_REG",
        itemsSummary: "Order Paid via Payment Gateway",
        paidAtIso: new Date().toISOString(),
      });
    }

    return NextResponse.json({ received: true, orderId: parsed.data.order_id });
  } catch {
    return NextResponse.json({ error: "Webhook processing error" }, { status: 500 });
  }
}

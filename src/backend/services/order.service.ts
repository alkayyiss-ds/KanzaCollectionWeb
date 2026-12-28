import { prisma } from "@/backend/db/prisma";
import { syncPaidOrderToWorkspace } from "@/backend/integrations/google-workspace.client";
import { maskPhone } from "@/security/crypto";

export class OrderService {
  static async listUserOrders(userId: string | null | undefined) {
    if (!userId) {
      return [];
    }

    const rows = await prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 30,
      include: { items: true },
    });

    return rows.map((r) => ({
      id: r.id,
      orderNumber: r.orderNumber,
      guestName: r.guestName,
      guestPhone: maskPhone(r.guestPhone),
      totalAmount: r.totalAmount,
      shippingCost: r.shippingCost,
      status: r.status,
      createdAtIso: r.createdAt.toISOString(),
      items: r.items.map((i) => ({
        id: i.id,
        productNameSnapshot: i.productNameSnapshot,
        variantSnapshot: i.variantSnapshot,
        priceAtPurchase: i.priceAtPurchase,
        quantity: i.quantity,
      })),
    }));
  }

  static async settlePayment(orderId: string, order: {
    readonly orderNumber: string;
    readonly guestName: string;
    readonly totalAmount: number;
    readonly shippingCost: number;
    readonly courierCode: string;
    readonly items: readonly {
      readonly productNameSnapshot: string;
      readonly variantSnapshot: string;
      readonly quantity: number;
    }[];
  }): Promise<boolean> {
    const paidAt = new Date();
    const updated = await prisma.$transaction(async (tx) => {
      const res = await tx.order.updateMany({
        where: { id: orderId, status: "PENDING" },
        data: { status: "PAID" },
      });
      if (res.count === 0) return false;

      await tx.payment.updateMany({
        where: { orderId },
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

    return updated;
  }
}

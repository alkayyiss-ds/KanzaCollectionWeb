import { prisma } from "@/backend/db/prisma";
import { syncPaidOrderToWorkspace } from "@/backend/integrations/google-workspace.client";
import { maskPhone } from "@/security/crypto";

export class OrderService {
  /**
   * Releases stock back to inventory for expired PENDING orders so abandoned checkouts
   * never permanently lock stock.
   */
  static async releaseExpiredPendingOrders(userId?: string): Promise<number> {
    const expiredOrders = await prisma.order.findMany({
      where: {
        status: "PENDING",
        expiresAt: { lt: new Date() },
        ...(userId ? { userId } : {}),
      },
      take: 20,
      include: { items: true },
    });

    let releasedCount = 0;
    for (const order of expiredOrders) {
      const cancelled = await prisma.$transaction(async (tx) => {
        const res = await tx.order.updateMany({
          where: { id: order.id, status: "PENDING" },
          data: { status: "CANCELLED" },
        });
        if (res.count === 0) return false;

        for (const item of order.items) {
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: { stock: { increment: item.quantity } },
          });
        }

        await tx.payment.updateMany({
          where: { orderId: order.id, status: "PENDING" },
          data: { status: "EXPIRED" },
        });

        await tx.orderTrackingEvent.create({
          data: {
            orderId: order.id,
            status: "CANCELLED",
            title: "Pesanan Kedaluwarsa",
            description: "Batas waktu pembayaran 15 menit berakhir. Stok dikembalikan.",
            location: "Sistem",
          },
        });
        return true;
      });
      if (cancelled) releasedCount += 1;
    }

    return releasedCount;
  }

  static async listUserOrders(userId: string | null | undefined) {
    if (!userId) {
      return [];
    }

    await this.releaseExpiredPendingOrders(userId).catch(() => 0);

    const rows = await prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 30,
      include: {
        items: true,
        payment: true,
        trackingEvents: { orderBy: { createdAt: "asc" } },
      },
    });

    return rows.map((r) => ({
      id: r.id,
      orderNumber: r.orderNumber,
      guestName: r.guestName,
      guestPhone: maskPhone(r.guestPhone),
      totalAmount: r.totalAmount,
      shippingCost: r.shippingCost,
      courierCode: r.courierCode,
      status: r.status,
      trackingNumber: r.trackingNumber,
      createdAtIso: r.createdAt.toISOString(),
      expiresAtIso: r.expiresAt.toISOString(),
      paymentUrl: r.payment?.paymentUrl ?? null,
      snapToken: r.payment?.snapToken ?? null,
      paymentProvider: r.payment?.provider ?? "QRIS_DEMO",
      items: r.items.map((i) => ({
        id: i.id,
        productNameSnapshot: i.productNameSnapshot,
        variantSnapshot: i.variantSnapshot,
        priceAtPurchase: i.priceAtPurchase,
        quantity: i.quantity,
      })),
      trackingEvents: r.trackingEvents.map((ev) => ({
        id: ev.id,
        status: ev.status,
        title: ev.title,
        description: ev.description,
        location: ev.location,
        createdAtIso: ev.createdAt.toISOString(),
      })),
    }));
  }

  static async cancelAndRestockOrder(
    orderId: string,
    items: readonly { readonly variantId: string; readonly quantity: number }[],
    paymentStatus: "EXPIRED" | "FAILED" = "FAILED"
  ): Promise<boolean> {
    return prisma.$transaction(async (tx) => {
      const res = await tx.order.updateMany({
        where: { id: orderId, status: "PENDING" },
        data: { status: "CANCELLED" },
      });
      if (res.count === 0) return false;

      for (const item of items) {
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stock: { increment: item.quantity } },
        });
      }

      await tx.payment.updateMany({
        where: { orderId },
        data: { status: paymentStatus },
      });

      await tx.orderTrackingEvent.create({
        data: {
          orderId,
          status: "CANCELLED",
          title: paymentStatus === "EXPIRED" ? "Pembayaran Kedaluwarsa" : "Pembayaran Dibatalkan",
          description: "Pesanan dibatalkan dan stok produk telah dikembalikan.",
          location: "Sistem",
        },
      });
      return true;
    });
  }

  static async settlePayment(
    orderId: string,
    order: {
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
    }
  ): Promise<boolean> {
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

      await tx.orderTrackingEvent.create({
        data: {
          orderId,
          status: "PAID",
          title: "Pembayaran Diterima",
          description: "Pembayaran terverifikasi. Pesanan sedang dipersiapkan oleh Kanza Collection.",
          location: "Kab. Situbondo",
        },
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

import crypto from "node:crypto";
import { prisma } from "@/backend/db/prisma";
import { redisCache } from "@/backend/cache/redis";
import { PricingService } from "@/domain/pricing/pricing.service";

export interface CheckoutItemInput {
  readonly variantId: string;
  readonly quantity: number;
}

export interface CheckoutInput {
  readonly userId: string;
  readonly customerName: string;
  readonly customerPhone: string;
  readonly shippingAddress: string;
  readonly courierCode: string;
  readonly items: readonly CheckoutItemInput[];
  readonly idempotencyKey?: string | null;
}

export interface CheckoutResult {
  readonly orderNumber: string;
  readonly status: string;
  readonly totalAmount: number;
  readonly expiresInMinutes: number;
  readonly paymentUrl: string;
}

export class CheckoutServiceError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string
  ) {
    super(message);
  }
}

export class CheckoutService {
  static async processCheckout(input: CheckoutInput): Promise<{
    readonly result: CheckoutResult;
    readonly fromIdempotencyCache: boolean;
  }> {
    if (input.idempotencyKey) {
      const cached = await redisCache
        .getJson<CheckoutResult>(`checkout:idemp:${input.idempotencyKey}`)
        .catch(() => null);
      if (cached) {
        return { result: cached, fromIdempotencyCache: true };
      }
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

      for (const reqItem of input.items) {
        const variant = await tx.productVariant.findFirst({
          where: {
            OR: [{ id: reqItem.variantId }, { sku: reqItem.variantId }],
          },
          include: { product: true },
        });

        if (!variant) {
          throw new CheckoutServiceError(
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
          throw new CheckoutServiceError(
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
          userId: input.userId,
          guestName: input.customerName,
          guestPhone: input.customerPhone,
          shippingSnapshot: { address: input.shippingAddress },
          courierCode: input.courierCode,
          shippingCost,
          discountAmount: totals.discountAmount,
          totalAmount: totals.totalAmount,
          status: "PENDING",
          expiresAt,
          items: { create: preparedItems },
          payment: {
            create: {
              provider: process.env.PAYMENT_PROVIDER ?? "QRIS_DEMO",
              paymentMethod: "QRIS",
              paymentUrl,
              idempotencyKey: input.idempotencyKey ?? crypto.randomUUID(),
              status: "PENDING",
            },
          },
        },
      });
    });

    const result: CheckoutResult = {
      orderNumber: createdOrder.orderNumber,
      status: createdOrder.status,
      totalAmount: createdOrder.totalAmount,
      expiresInMinutes: 15,
      paymentUrl,
    };

    if (input.idempotencyKey) {
      await redisCache
        .setJson(`checkout:idemp:${input.idempotencyKey}`, result, 900)
        .catch(() => {});
    }

    return { result, fromIdempotencyCache: false };
  }
}

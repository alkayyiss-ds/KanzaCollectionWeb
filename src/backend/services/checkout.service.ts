import crypto from "node:crypto";
import { prisma } from "@/backend/db/prisma";
import { redisCache } from "@/backend/cache/redis";
import { PricingService } from "@/domain/pricing/pricing.service";
import {
  calculatePaymentAdminFee,
  getPaymentMethodOption,
  PaymentMethodCode,
} from "@/domain/pricing/payment-methods";
import { MidtransClient } from "@/backend/integrations/midtrans.client";
import { OrderService } from "@/backend/services/order.service";
import { ShippingService } from "@/backend/services/shipping.service";
import { STORE_ORIGIN } from "@/backend/integrations/rajaongkir.client";
import {
  buildCheckoutIdempotencyCacheKey,
  buildScopedPaymentIdempotencyKey,
} from "@/security/order-session";

export interface CheckoutItemInput {
  readonly variantId: string;
  readonly quantity: number;
}

export interface CheckoutInput {
  readonly userId: string;
  readonly customerEmail?: string;
  readonly customerName: string;
  readonly customerPhone: string;
  readonly shippingAddress: string;
  readonly city?: string;
  readonly province?: string;
  readonly postalCode?: string;
  readonly courierCode: string;
  readonly paymentMethod?: PaymentMethodCode;
  readonly items: readonly CheckoutItemInput[];
  readonly idempotencyKey?: string | null;
}

export interface CheckoutResult {
  readonly orderNumber: string;
  readonly status: string;
  readonly totalAmount: number;
  readonly adminFee: number;
  readonly paymentMethod: PaymentMethodCode;
  readonly expiresInMinutes: number;
  readonly paymentUrl: string;
  readonly snapToken?: string;
  readonly paymentProvider: "MIDTRANS" | "QRIS_DEMO";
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
    const scopedCacheKey = input.idempotencyKey
      ? buildCheckoutIdempotencyCacheKey(input.userId, input.idempotencyKey)
      : null;

    if (scopedCacheKey) {
      const cached = await redisCache
        .getJson<CheckoutResult>(scopedCacheKey)
        .catch(() => null);
      if (cached) {
        return { result: cached, fromIdempotencyCache: true };
      }
    }

    // Reclaim stock from expired pending orders before validating inventory
    await OrderService.releaseExpiredPendingOrders().catch(() => 0);

    // Pre-fetch item weights outside the DB transaction so external RajaOngkir HTTP calls
    // never keep a Neon PostgreSQL transaction open.
    const variantIds = input.items.map((i) => i.variantId);
    const weightRows = await prisma.productVariant.findMany({
      where: {
        OR: [{ id: { in: variantIds } }, { sku: { in: variantIds } }],
      },
      include: { product: { select: { weightGrams: true } } },
    });

    let totalWeightGrams = 0;
    for (const reqItem of input.items) {
      const matched = weightRows.find(
        (v) => v.id === reqItem.variantId || v.sku === reqItem.variantId
      );
      totalWeightGrams += (matched?.product.weightGrams ?? 350) * reqItem.quantity;
    }

    const resolvedShipping = await ShippingService.resolveAuthoritativeCost({
      courierCode: input.courierCode,
      province: input.province,
      city: input.city,
      postalCode: input.postalCode,
      weightGrams: totalWeightGrams,
    });

    const shippingCost = resolvedShipping.cost;
    const resolvedCourierCode = resolvedShipping.courierCode;
    const paymentOption = getPaymentMethodOption(input.paymentMethod);
    const orderNumber = `KNZ-${Date.now().toString(36).toUpperCase()}-${crypto
      .randomBytes(2)
      .toString("hex")
      .toUpperCase()}`;
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    const fallbackPaymentUrl = `${appUrl}/orders?created=${encodeURIComponent(
      orderNumber
    )}`;
    const useMidtrans =
      (process.env.PAYMENT_PROVIDER ?? "MIDTRANS") === "MIDTRANS" &&
      MidtransClient.isConfigured();

    const { createdOrder, preparedItems, adminFee } = await prisma.$transaction(async (tx) => {
      const itemsToCreate: {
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

        itemsToCreate.push({
          variantId: variant.id,
          productNameSnapshot: variant.product.name,
          variantSnapshot: `${variant.size} • ${variant.color}`,
          priceAtPurchase: priceInfo.effectivePrice,
          quantity: reqItem.quantity,
        });
      }

      const baseSubtotal = itemsToCreate.reduce(
        (sum, item) => sum + item.priceAtPurchase * item.quantity,
        0
      );
      const adminFee = calculatePaymentAdminFee(
        paymentOption.code,
        baseSubtotal + shippingCost
      );

      const totals = PricingService.calculateOrderTotal(
        itemsToCreate.map((i) => ({
          unitPrice: i.priceAtPurchase,
          quantity: i.quantity,
        })),
        shippingCost,
        0,
        adminFee
      );

      const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

      const order = await tx.order.create({
        data: {
          orderNumber,
          userId: input.userId,
          guestName: input.customerName,
          guestPhone: input.customerPhone,
          guestEmail: input.customerEmail ?? null,
          shippingSnapshot: {
            origin: STORE_ORIGIN,
            address: input.shippingAddress,
            ...(input.city ? { city: input.city } : {}),
            ...(input.province ? { province: input.province } : {}),
            ...(input.postalCode ? { postalCode: input.postalCode } : {}),
            weightGrams: totalWeightGrams,
            paymentMethod: paymentOption.code,
            adminFee: totals.adminFee,
          },
          courierCode: resolvedCourierCode,
          shippingCost,
          discountAmount: totals.discountAmount,
          totalAmount: totals.totalAmount,
          status: "PENDING",
          expiresAt,
          items: { create: itemsToCreate },
          payment: {
            create: {
              provider: useMidtrans ? "MIDTRANS" : "QRIS_DEMO",
              paymentMethod: paymentOption.code,
              paymentUrl: fallbackPaymentUrl,
              idempotencyKey: input.idempotencyKey
                ? buildScopedPaymentIdempotencyKey(input.userId, input.idempotencyKey)
                : crypto.randomUUID(),
              status: "PENDING",
            },
          },
          trackingEvents: {
            create: [
              {
                status: "PENDING",
                title: "Pesanan Dibuat",
                description:
                  "Pesanan berhasil dibuat dan stok dikunci selama 15 menit.",
                location: STORE_ORIGIN.city,
              },
            ],
          },
        },
      });

      // Clear user's persisted DB cart atomically inside checkout transaction
      await tx.cartItem.deleteMany({
        where: { userId: input.userId },
      });

      return { createdOrder: order, preparedItems: itemsToCreate, adminFee: totals.adminFee };
    });

    let finalPaymentUrl = fallbackPaymentUrl;
    let snapToken: string | undefined;
    let paymentProvider: "MIDTRANS" | "QRIS_DEMO" = "QRIS_DEMO";

    if (useMidtrans) {
      const snap = await MidtransClient.createSnapTransaction({
        orderNumber: createdOrder.orderNumber,
        totalAmount: createdOrder.totalAmount,
        shippingCost: createdOrder.shippingCost,
        adminFee,
        adminFeeLabel: `Biaya Admin (${paymentOption.code})`,
        enabledPayments: paymentOption.enabledPayments,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        customerEmail: input.customerEmail,
        items: preparedItems.map((i) => ({
          id: i.variantId,
          price: i.priceAtPurchase,
          quantity: i.quantity,
          name: `${i.productNameSnapshot} (${i.variantSnapshot})`,
        })),
        finishUrl: fallbackPaymentUrl,
      });

      if (snap) {
        finalPaymentUrl = snap.redirectUrl;
        snapToken = snap.token;
        paymentProvider = "MIDTRANS";

        await prisma.payment
          .updateMany({
            where: { orderId: createdOrder.id },
            data: {
              provider: "MIDTRANS",
              snapToken: snap.token,
              paymentUrl: snap.redirectUrl,
            },
          })
          .catch(() => {});
      }
    }

    const result: CheckoutResult = {
      orderNumber: createdOrder.orderNumber,
      status: createdOrder.status,
      totalAmount: createdOrder.totalAmount,
      adminFee,
      paymentMethod: paymentOption.code,
      expiresInMinutes: 15,
      paymentUrl: finalPaymentUrl,
      ...(snapToken ? { snapToken } : {}),
      paymentProvider,
    };

    if (scopedCacheKey) {
      await redisCache
        .setJson(scopedCacheKey, result, 900)
        .catch(() => {});
    }

    return { result, fromIdempotencyCache: false };
  }
}

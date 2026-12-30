import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/backend/db/prisma";
import { ShippingService } from "@/backend/services/shipping.service";

const shippingRatesRequestSchema = z.object({
  province: z.string().trim().max(80).optional().default(""),
  city: z.string().trim().max(80).optional().default(""),
  postalCode: z.string().trim().max(12).optional().default(""),
  items: z
    .array(
      z.object({
        variantId: z.string().trim().min(1).max(64),
        quantity: z.number().int().positive().max(20),
      })
    )
    .min(1)
    .max(30),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = shippingRatesRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Parameter kalkulasi ongkir tidak valid." },
        { status: 400 }
      );
    }

    const variantIds = parsed.data.items.map((i) => i.variantId);
    const variants = await prisma.productVariant
      .findMany({
        where: {
          OR: [{ id: { in: variantIds } }, { sku: { in: variantIds } }],
        },
        include: { product: { select: { weightGrams: true } } },
      })
      .catch(() => []);

    let totalWeightGrams = 0;
    for (const reqItem of parsed.data.items) {
      const matched = variants.find(
        (v) => v.id === reqItem.variantId || v.sku === reqItem.variantId
      );
      const unitWeight = matched?.product.weightGrams ?? 350;
      totalWeightGrams += unitWeight * reqItem.quantity;
    }

    const quote = await ShippingService.getRates({
      province: parsed.data.province,
      city: parsed.data.city,
      postalCode: parsed.data.postalCode,
      weightGrams: totalWeightGrams,
    });

    return NextResponse.json(quote);
  } catch {
    return NextResponse.json(
      { error: "Gagal mengambil tarif pengiriman." },
      { status: 500 }
    );
  }
}

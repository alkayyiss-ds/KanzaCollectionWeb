import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/backend/db/prisma";
import { getAuthenticatedUserId } from "@/security/auth";
import { PricingService } from "@/domain/pricing/pricing.service";

const upsertCartItemSchema = z.object({
  variantId: z.string().trim().min(1).max(64),
  quantity: z.number().int().min(0).max(50),
});

export async function GET() {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ items: [] }, { status: 200 });
  }

  const rows = await prisma.cartItem.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    include: {
      variant: {
        include: {
          product: {
            include: {
              brand: true,
              images: { orderBy: { sortOrder: "asc" }, take: 1 },
            },
          },
        },
      },
    },
  });

  const items = rows.map((row) => {
    const price = PricingService.calculateDisplay(
      row.variant.product.basePrice,
      row.variant.product.promoPrice
    );
    return {
      productId: row.variant.product.id,
      productSlug: row.variant.product.slug,
      productName: row.variant.product.name,
      brandName: row.variant.product.brand.name,
      variantId: row.variant.id,
      sku: row.variant.sku,
      size: row.variant.size,
      color: row.variant.color,
      imageUrl: row.variant.product.images[0]?.cdnUrl ?? "",
      unitPrice: price.effectivePrice,
      originalPrice: price.originalPrice,
      quantity: Math.min(row.quantity, Math.max(1, row.variant.stock)),
      maxStock: row.variant.stock,
    };
  });

  return NextResponse.json({ items });
}

export async function PUT(request: NextRequest) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = upsertCartItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid cart item" }, { status: 400 });
  }

  const { variantId, quantity } = parsed.data;

  if (quantity <= 0) {
    await prisma.cartItem.deleteMany({
      where: { userId, variantId },
    });
    return NextResponse.json({ removed: true, variantId });
  }

  const variant = await prisma.productVariant.findUnique({
    where: { id: variantId },
    select: { id: true, stock: true },
  });
  if (!variant || variant.stock <= 0) {
    return NextResponse.json({ error: "Variant unavailable" }, { status: 404 });
  }

  const clampedQty = Math.min(quantity, variant.stock);
  await prisma.cartItem.upsert({
    where: { userId_variantId: { userId, variantId } },
    update: { quantity: clampedQty },
    create: { userId, variantId, quantity: clampedQty },
  });

  return NextResponse.json({ saved: true, variantId, quantity: clampedQty });
}

export async function DELETE() {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await prisma.cartItem.deleteMany({ where: { userId } });
  return NextResponse.json({ cleared: true });
}

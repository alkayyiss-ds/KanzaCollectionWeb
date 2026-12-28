import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/backend/db/prisma";
import { getAuthenticatedUserId } from "@/security/auth";

const wishlistToggleSchema = z.object({
  productId: z.string().trim().min(1).max(64),
});

export async function GET() {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ productIds: [] }, { status: 200 });
  }

  const rows = await prisma.wishlistItem.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: { productId: true },
  });

  return NextResponse.json({
    productIds: rows.map((r) => r.productId),
  });
}

export async function POST(request: NextRequest) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = wishlistToggleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid productId" }, { status: 400 });
  }

  const { productId } = parsed.data;
  const existing = await prisma.wishlistItem.findUnique({
    where: { userId_productId: { userId, productId } },
  });

  if (existing) {
    await prisma.wishlistItem.delete({ where: { id: existing.id } });
    return NextResponse.json({ wishlisted: false, productId });
  }

  // Only insert if product exists in DB (ignore static fallback IDs gracefully)
  const productExists = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true },
  });
  if (!productExists) {
    return NextResponse.json({ wishlisted: false, productId });
  }

  await prisma.wishlistItem.create({
    data: { userId, productId },
  });

  return NextResponse.json({ wishlisted: true, productId });
}

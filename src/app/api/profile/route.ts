import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/backend/db/prisma";
import { getAuthenticatedUserId } from "@/security/auth";

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(100),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s()]{8,20}$/, "Nomor HP/WhatsApp tidak valid"),
  fullAddress: z
    .string()
    .trim()
    .min(10, "Alamat lengkap minimal 10 karakter")
    .max(500),
  city: z.string().trim().min(2).max(80).default("Jakarta"),
  district: z.string().trim().max(80).default("-"),
  province: z.string().trim().min(2).max(80).default("DKI Jakarta"),
  postalCode: z.string().trim().max(12).default("10110"),
  bio: z.string().trim().max(240).optional().default(""),
  avatarColor: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/)
    .default("#24354F"),
  preferences: z
    .object({
      preferredCategories: z.array(z.string().max(40)).max(5).default([]),
      preferredSize: z.string().trim().max(10).default(""),
      maxBudget: z.number().int().min(0).max(50_000_000).default(0),
    })
    .optional(),
});

export async function GET() {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      bio: true,
      avatarColor: true,
      preferences: true,
      emailVerifiedAt: true,
      addresses: {
        orderBy: { isDefault: "desc" },
        take: 1,
      },
    },
  });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  return NextResponse.json({ user });
}

export async function PUT(request: NextRequest) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data profil tidak valid." },
      { status: 400 }
    );
  }

  const data = parsed.data;

  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      name: data.name,
      phone: data.phone,
      bio: data.bio || null,
      avatarColor: data.avatarColor,
      preferences: data.preferences ?? undefined,
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      bio: true,
      avatarColor: true,
      preferences: true,
    },
  });

  const existingAddr = await prisma.address.findFirst({
    where: { userId, isDefault: true },
  });

  if (existingAddr) {
    await prisma.address.update({
      where: { id: existingAddr.id },
      data: {
        recipientName: data.name,
        phone: data.phone,
        fullAddress: data.fullAddress,
        city: data.city,
        district: data.district,
        province: data.province,
        postalCode: data.postalCode,
      },
    });
  } else {
    await prisma.address.create({
      data: {
        userId,
        recipientName: data.name,
        phone: data.phone,
        fullAddress: data.fullAddress,
        city: data.city,
        district: data.district,
        province: data.province,
        postalCode: data.postalCode,
        isDefault: true,
      },
    });
  }

  return NextResponse.json({ saved: true, user });
}

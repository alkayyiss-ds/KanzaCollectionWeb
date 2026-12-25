import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import {
  USER_SESSION_COOKIE,
  verifyUserSessionToken,
} from "@/lib/auth/user-session";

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

export async function GET(request: NextRequest) {
  const token = request.cookies.get(USER_SESSION_COOKIE)?.value;
  const session = verifyUserSessionToken(token);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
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
  const token = request.cookies.get(USER_SESSION_COOKIE)?.value;
  const session = verifyUserSessionToken(token);
  if (!session) {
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

  const updated = await prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id: session.userId },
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

    const existingAddr = await tx.address.findFirst({
      where: { userId: session.userId, isDefault: true },
    });

    if (existingAddr) {
      await tx.address.update({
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
      await tx.address.create({
        data: {
          userId: session.userId,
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

    return user;
  });

  return NextResponse.json({ saved: true, user: updated });
}

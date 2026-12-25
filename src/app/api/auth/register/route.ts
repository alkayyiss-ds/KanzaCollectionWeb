import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { hashPassword, hashToken } from "@/lib/auth/password";
import { sendActivationEmail } from "@/lib/auth/resend-mailer";
import { checkRateLimit } from "@/lib/security/rate-limit";

const registerSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Format email tidak valid")
    .max(150)
    .refine(
      (val) => val.endsWith("@gmail.com") || val.endsWith("@googlemail.com"),
      "Gunakan alamat Gmail (@gmail.com) untuk mendaftar"
    ),
  password: z
    .string()
    .min(8, "Password minimal 8 karakter")
    .max(128, "Password maksimal 128 karakter"),
  name: z
    .string()
    .trim()
    .min(2, "Nama minimal 2 karakter")
    .max(100, "Nama maksimal 100 karakter"),
});

export async function POST(request: NextRequest) {
  try {
    const clientIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      request.headers.get("x-real-ip") ??
      "unknown";
    const rl = await checkRateLimit(`auth-register:${clientIp}`, 10, 300);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak percobaan pendaftaran. Coba lagi sebentar." },
        { status: 429, headers: { "Retry-After": String(rl.resetInSeconds) } }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data pendaftaran tidak valid." },
        { status: 400 }
      );
    }

    const { email, password, name } = parsed.data;
    const existing = await prisma.user.findUnique({ where: { email } });

    if (existing?.emailVerifiedAt) {
      return NextResponse.json(
        { error: "Email Gmail ini sudah terdaftar dan aktif. Silakan login." },
        { status: 409 }
      );
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    const activationTokenHash = hashToken(rawToken);
    const activationExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const passwordHash = hashPassword(password);

    if (existing) {
      await prisma.user.update({
        where: { id: existing.id },
        data: {
          name,
          passwordHash,
          activationTokenHash,
          activationExpiresAt,
        },
      });
    } else {
      await prisma.user.create({
        data: {
          name,
          email,
          passwordHash,
          activationTokenHash,
          activationExpiresAt,
        },
      });
    }

    const mailResult = await sendActivationEmail({
      toEmail: email,
      name,
      rawToken,
    });

    return NextResponse.json(
      {
        registered: true,
        email,
        emailSent: mailResult.sent,
        message: mailResult.sent
          ? "Link aktivasi telah dikirim ke Gmail Anda. Cek Inbox atau folder Spam."
          : "Akun dibuat, namun RESEND_API_KEY belum aktif di server. Anda dapat mengirim ulang aktivasi setelah konfigurasi.",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Gagal memproses pendaftaran akun." },
      { status: 500 }
    );
  }
}

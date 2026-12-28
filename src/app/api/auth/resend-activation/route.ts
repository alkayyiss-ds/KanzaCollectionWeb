import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/backend/db/prisma";
import { hashToken } from "@/security/password";
import { sendActivationEmail } from "@/backend/integrations/email.mailer";
import { checkRateLimit } from "@/security/rate-limit";

const resendSchema = z.object({
  email: z.string().trim().toLowerCase().email("Format email tidak valid").max(150),
});

export async function POST(request: NextRequest) {
  try {
    const clientIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      request.headers.get("x-real-ip") ??
      "unknown";

    const body = await request.json().catch(() => null);
    const parsed = resendSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Masukkan email Gmail yang valid." },
        { status: 400 }
      );
    }

    const email = parsed.data.email;
    const rl = await checkRateLimit(`auth-resend:${clientIp}:${email}`, 3, 300);
    if (!rl.allowed) {
      return NextResponse.json(
        {
          error: `Tunggu ${rl.resetInSeconds} detik sebelum mengirim ulang aktivasi.`,
        },
        { status: 429, headers: { "Retry-After": String(rl.resetInSeconds) } }
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });
    // Generic response if not found to prevent user enumeration
    if (!user) {
      return NextResponse.json({
        sent: true,
        message: "Jika email terdaftar dan belum aktif, link aktivasi baru telah dikirim.",
      });
    }

    if (user.emailVerifiedAt) {
      return NextResponse.json(
        { error: "Akun ini sudah aktif. Silakan langsung login." },
        { status: 409 }
      );
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    await prisma.user.update({
      where: { id: user.id },
      data: {
        activationTokenHash: hashToken(rawToken),
        activationExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    const mailResult = await sendActivationEmail({
      toEmail: user.email,
      name: user.name,
      rawToken,
    });

    return NextResponse.json({
      sent: mailResult.sent,
      message: mailResult.sent
        ? "Link aktivasi baru telah dikirim ulang ke Gmail Anda."
        : "Gagal mengirim email aktivasi saat ini. Silakan periksa konfigurasi atau coba lagi sebentar.",
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal mengirim ulang email aktivasi." },
      { status: 500 }
    );
  }
}

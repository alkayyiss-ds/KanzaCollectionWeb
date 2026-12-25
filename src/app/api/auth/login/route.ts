import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { verifyPassword } from "@/lib/auth/password";
import {
  createUserSessionToken,
  getUserSessionCookieOptions,
} from "@/lib/auth/user-session";
import { checkRateLimit } from "@/lib/security/rate-limit";

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Email tidak valid").max(150),
  password: z.string().min(1, "Password wajib diisi").max(128),
});

export async function POST(request: NextRequest) {
  try {
    const clientIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      request.headers.get("x-real-ip") ??
      "unknown";
    const rl = await checkRateLimit(`auth-login:${clientIp}`, 15, 300);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak percobaan login. Coba lagi dalam beberapa menit." },
        { status: 429, headers: { "Retry-After": String(rl.resetInSeconds) } }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Email atau password tidak valid." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      include: { addresses: { take: 1 } },
    });

    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      return NextResponse.json(
        { error: "Email atau password salah." },
        { status: 401 }
      );
    }

    if (!user.emailVerifiedAt) {
      return NextResponse.json(
        {
          error: "Akun belum diaktivasi. Silakan cek Gmail Anda atau kirim ulang link aktivasi.",
          needsActivation: true,
          email: user.email,
        },
        { status: 403 }
      );
    }

    const needsOnboarding = !user.phone || user.addresses.length === 0;
    const token = createUserSessionToken(user.id);
    const response = NextResponse.json({
      loggedIn: true,
      needsOnboarding,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    });
    response.cookies.set({
      ...getUserSessionCookieOptions(),
      value: token,
    });
    return response;
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan saat login." },
      { status: 500 }
    );
  }
}

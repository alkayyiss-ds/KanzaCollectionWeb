import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/backend/db/prisma";
import { hashToken } from "@/security/password";

export async function GET(request: NextRequest) {
  const rawToken = request.nextUrl.searchParams.get("token")?.trim() ?? "";
  if (!rawToken || rawToken.length < 32 || rawToken.length > 256) {
    return NextResponse.redirect(new URL("/login?error=invalid_token", request.url));
  }

  try {
    const tokenHash = hashToken(rawToken);
    const user = await prisma.user.findFirst({
      where: {
        activationTokenHash: tokenHash,
        activationExpiresAt: { gt: new Date() },
      },
    });

    if (!user) {
      return NextResponse.redirect(new URL("/login?error=expired_token", request.url));
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerifiedAt: new Date(),
        activationTokenHash: null,
        activationExpiresAt: null,
      },
    });

    return NextResponse.redirect(new URL("/login?verified=1", request.url));
  } catch {
    return NextResponse.redirect(new URL("/login?error=verify_failed", request.url));
  }
}

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { hashToken } from "@/lib/auth/password";
import {
  createUserSessionToken,
  getUserSessionCookieOptions,
} from "@/lib/auth/user-session";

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

    const sessionToken = createUserSessionToken(user.id);
    const response = NextResponse.redirect(new URL("/profile?verified=1", request.url));
    response.cookies.set({
      ...getUserSessionCookieOptions(),
      value: sessionToken,
    });
    return response;
  } catch {
    return NextResponse.redirect(new URL("/login?error=verify_failed", request.url));
  }
}

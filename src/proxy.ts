import { NextRequest, NextResponse } from "next/server";
import { applySecurityHeaders, isSameOriginAllowed } from "@/security/headers";

interface RateBucket {
  count: number;
  expiresAt: number;
}

const MAX_BUCKETS = 5000;
const rateBuckets = new Map<string, RateBucket>();

function getClientIp(request: NextRequest): string {
  const platformIp =
    request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("cf-connecting-ip")?.trim() ??
    request.headers.get("x-real-ip")?.trim();
  if (platformIp) return platformIp;

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    // Use right-most proxy hop to make client spoofing harder
    return forwarded.split(",").at(-1)?.trim() || "unknown";
  }
  return "unknown";
}

function checkProxyRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  if (rateBuckets.size >= MAX_BUCKETS) {
    for (const [k, v] of rateBuckets.entries()) {
      if (v.expiresAt <= now) rateBuckets.delete(k);
    }
    if (rateBuckets.size >= MAX_BUCKETS) {
      const first = rateBuckets.keys().next().value;
      if (first) rateBuckets.delete(first);
    }
  }

  const existing = rateBuckets.get(key);
  if (!existing || existing.expiresAt <= now) {
    rateBuckets.set(key, { count: 1, expiresAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }

  existing.count += 1;
  if (existing.count > limit) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.expiresAt - now) / 1000)),
    };
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/api/")) {
    const isExternalWebhook =
      pathname.startsWith("/api/webhooks/") ||
      pathname.startsWith("/api/telegram/");

    const isMutating = ["POST", "PUT", "PATCH", "DELETE"].includes(request.method);
    if (isMutating && !isExternalWebhook && !isSameOriginAllowed(request)) {
      return applySecurityHeaders(
        NextResponse.json({ error: "Forbidden origin" }, { status: 403 })
      );
    }

    const contentLength = Number(request.headers.get("content-length") ?? "0");
    if (Number.isFinite(contentLength) && contentLength > 1024 * 1024) {
      return applySecurityHeaders(
        NextResponse.json({ error: "Payload too large" }, { status: 413 })
      );
    }

    const ip = getClientIp(request);
    const isCheckout = pathname === "/api/checkout";
    const limit = isCheckout ? 12 : isExternalWebhook ? 60 : 40;
    const rl = checkProxyRateLimit(
      `${ip}:${isCheckout ? "checkout" : "api"}`,
      limit,
      60_000
    );

    if (!rl.allowed) {
      const res = NextResponse.json(
        { error: "Terlalu banyak permintaan. Silakan coba lagi sebentar." },
        { status: 429 }
      );
      res.headers.set("Retry-After", String(rl.retryAfterSec));
      return applySecurityHeaders(res);
    }
  }

  return applySecurityHeaders(NextResponse.next());
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};

import { NextRequest, NextResponse } from "next/server";

interface RateBucket {
  count: number;
  expiresAt: number;
}

const MAX_BUCKETS = 5000;
const rateBuckets = new Map<string, RateBucket>();

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip") ?? "unknown";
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

function isSameOriginAllowed(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // Non-browser clients or same-origin without Origin header

  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!host) return false;

  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}

function applySecurityHeaders(response: NextResponse): NextResponse {
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://images.unsplash.com https://res.cloudinary.com",
    "font-src 'self' data:",
    "connect-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");

  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), interest-cohort=()"
  );
  response.headers.set("X-DNS-Prefetch-Control", "off");

  if (process.env.NODE_ENV === "production") {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains"
    );
  }

  return response;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/api/")) {
    const isExternalWebhook =
      pathname.startsWith("/api/webhooks/") ||
      pathname.startsWith("/api/telegram/");

    // Layer 1a: CSRF / Same-Origin guard for browser-facing state-changing endpoints
    const isMutating = ["POST", "PUT", "PATCH", "DELETE"].includes(request.method);
    if (isMutating && !isExternalWebhook && !isSameOriginAllowed(request)) {
      return applySecurityHeaders(
        NextResponse.json({ error: "Forbidden origin" }, { status: 403 })
      );
    }

    // Layer 1b: Payload size guard (1 MB max for JSON APIs)
    const contentLength = Number(request.headers.get("content-length") ?? "0");
    if (Number.isFinite(contentLength) && contentLength > 1024 * 1024) {
      return applySecurityHeaders(
        NextResponse.json({ error: "Payload too large" }, { status: 413 })
      );
    }

    // Layer 1c: Rate limiting per IP & route group
    const ip = getClientIp(request);
    const isCheckout = pathname === "/api/checkout";
    const limit = isCheckout ? 12 : isExternalWebhook ? 60 : 40;
    const rl = checkProxyRateLimit(`${ip}:${isCheckout ? "checkout" : "api"}`, limit, 60_000);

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

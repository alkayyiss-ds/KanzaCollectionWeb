export interface HeaderReader {
  get(name: string): string | null;
}

const PRIVATE_ROUTE_REGEX =
  /^\/(profile|orders|cart|wishlist|login|register)(\/|$)/;

/**
 * Extracts trusted client IP prioritizing platform/edge-validated headers
 * (Vercel / Cloudflare) over spoofable left-most X-Forwarded-For entries.
 */
export function getTrustedClientIp(headers: HeaderReader): string {
  const platformIp =
    headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("cf-connecting-ip")?.trim() ||
    headers.get("x-real-ip")?.trim();
  if (platformIp) return platformIp;

  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",").at(-1)?.trim() || "unknown";
  }
  return "unknown";
}

/**
 * Verifies same-origin for browser state-changing requests using Origin,
 * falling back to Sec-Fetch-Site and Referer checks when Origin is absent.
 */
export function isOriginHeaderAllowed(headers: HeaderReader): boolean {
  const host = (
    headers.get("x-forwarded-host") ?? headers.get("host")
  )?.trim();

  const origin = headers.get("origin")?.trim();
  if (origin) {
    if (!host) return false;
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }

  const secFetchSite = headers.get("sec-fetch-site")?.trim().toLowerCase();
  if (secFetchSite === "cross-site") {
    return false;
  }

  const referer = headers.get("referer")?.trim();
  if (referer) {
    if (!host) return false;
    try {
      return new URL(referer).host === host;
    } catch {
      return false;
    }
  }

  return true;
}

/**
 * Returns true for API endpoints and user-authenticated/personal pages
 * that must never be cached by Cloudflare CDN or shared proxies.
 */
export function isPrivateRoutePath(pathname: string): boolean {
  return pathname.startsWith("/api/") || PRIVATE_ROUTE_REGEX.test(pathname);
}

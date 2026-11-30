import type { NextRequest } from "next/server";

function normalizeIp(value: string): string {
  let ip = value.trim().toLowerCase();

  // Handle bracketed IPv6 and IPv4 addresses that include a port.
  if (ip.startsWith("[") && ip.includes("]")) {
    ip = ip.slice(1, ip.indexOf("]"));
  } else if (/^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(ip)) {
    ip = ip.slice(0, ip.lastIndexOf(":"));
  }

  if (ip.startsWith("::ffff:")) ip = ip.slice(7);
  return ip;
}

function isLoopbackHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  return (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host === "::1" ||
    host === "0.0.0.0" ||
    /^127(?:\.\d{1,3}){3}$/.test(host)
  );
}

/**
 * Returns true for local development requests and configured IP exclusions.
 * The request IP is only read for this comparison; it is never persisted.
 */
export function shouldExcludeAnalyticsRequest(request: NextRequest): boolean {
  // VisitorTracker is also disabled in development, but enforce this server-side.
  if (process.env.NODE_ENV !== "production") return true;

  if (isLoopbackHost(request.nextUrl.hostname)) return true;

  const excludedIps = new Set(
    (process.env.ANALYTICS_EXCLUDED_IPS || "")
      .split(",")
      .map(normalizeIp)
      .filter(Boolean),
  );

  if (excludedIps.size === 0) return false;

  // Prefer Vercel's platform-provided client IP header; fall back to standard
  // reverse-proxy headers for local/staging compatibility.
  const vercelIp = request.headers.get("x-vercel-forwarded-for");
  const forwardedFor = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");
  const candidate = vercelIp?.split(",")[0] || forwardedFor?.split(",")[0] || realIp || "";
  const clientIp = normalizeIp(candidate);

  return Boolean(clientIp && excludedIps.has(clientIp));
}

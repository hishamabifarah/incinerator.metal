import { NextRequest, NextResponse } from "next/server";
import { getDb } from "../../../lib/db";
import { shouldExcludeAnalyticsRequest } from "../../../lib/analytics-privacy";

function browserFamily(ua: string) {
  if (/edg\//i.test(ua)) return "Edge";
  if (/opr\//i.test(ua)) return "Opera";
  if (/firefox\//i.test(ua)) return "Firefox";
  if (/chrome\//i.test(ua) && !/edg\//i.test(ua)) return "Chrome";
  if (/safari\//i.test(ua) && !/chrome\//i.test(ua)) return "Safari";
  return "Other";
}
function osFamily(ua: string) {
  if (/windows/i.test(ua)) return "Windows";
  if (/android/i.test(ua)) return "Android";
  if (/iphone|ipad|ios/i.test(ua)) return "iOS";
  if (/mac os|macintosh/i.test(ua)) return "macOS";
  if (/linux/i.test(ua)) return "Linux";
  return "Other";
}

export async function POST(request: NextRequest) {
  try {
    if (shouldExcludeAnalyticsRequest(request)) {
      return NextResponse.json({ success: true, skipped: "excluded-visitor" });
    }

    const body = await request.json();
    const pathname = typeof body.pathname === "string" ? body.pathname.slice(0, 300) : "";
    if (!pathname.startsWith("/") || pathname.startsWith("/admin") || pathname.startsWith("/api")) {
      return NextResponse.json({ success: true, skipped: "path" });
    }

    const countryHeader = request.headers.get("x-vercel-ip-country") || "";
    const countryCode = /^[A-Z]{2}$/.test(countryHeader) ? countryHeader : null;
    const ua = request.headers.get("user-agent") || "";
    if (/bot|crawler|spider|preview|headless/i.test(ua)) return NextResponse.json({ success: true, skipped: "bot-user-agent" });
    const deviceType = /tablet|ipad|android(?!.*mobile)/i.test(ua) ? "tablet" : /mobile|iphone|ipod|android/i.test(ua) ? "mobile" : "desktop";
    const referrer = request.headers.get("referer");
    let referrerHost: string | null = null;
    if (referrer) {
      try { referrerHost = new URL(referrer).hostname.slice(0, 255); } catch { referrerHost = null; }
    }
    const screenCategory = ["compact", "standard", "wide"].includes(body.screenCategory) ? body.screenCategory : "unknown";
    const isEntry = body.isEntry === true;

    await getDb()`
      INSERT INTO page_views
        (country_code, pathname, referrer, device_type, browser_family, os_family, screen_category, is_entry)
      VALUES
        (${countryCode}, ${pathname}, ${referrerHost}, ${deviceType}, ${browserFamily(ua)}, ${osFamily(ua)}, ${screenCategory}, ${isEntry})
    `;
    return NextResponse.json({ success: true, stored: true });
  } catch (error) {
    console.error("Analytics page view could not be stored:", error);
    const detail = process.env.NODE_ENV !== "production" && error instanceof Error ? error.message : undefined;
    return NextResponse.json({ success: false, detail }, { status: 503 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { getDb } from "../../../../lib/db";
import { shouldExcludeAnalyticsRequest } from "../../../../lib/analytics-privacy";

const ALLOWED_EVENTS = new Set([
  "archive_item_view",
  "cup_open",
  "band_mention_view",
  "gallery_open",
  "gallery_navigation",
  "archive_search",
  "external_link_click",
  "page_exit",
  "page_duration",
]);
const ALLOWED_CATEGORIES = new Set([
  "festivals", "concerts", "vinyl", "shirts", "meet-and-greets", "seen-live", "cups", "other",
]);

function cleanText(value: unknown, max: number) {
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/[\u0000-\u001f\u007f]/g, " ").trim();
  return cleaned ? cleaned.slice(0, max) : null;
}

export async function POST(request: NextRequest) {
  try {
    if (shouldExcludeAnalyticsRequest(request)) {
      return NextResponse.json({ success: true, skipped: "excluded-visitor" });
    }

    const body = await request.json();
    const eventType = cleanText(body.eventType, 40);
    const pathname = cleanText(body.pathname, 300) || "";
    if (!eventType || !ALLOWED_EVENTS.has(eventType)) {
      return NextResponse.json({ success: true, skipped: "event" });
    }
    if (!pathname.startsWith("/") || pathname.startsWith("/admin") || pathname.startsWith("/api")) {
      return NextResponse.json({ success: true, skipped: "path" });
    }
    const ua = request.headers.get("user-agent") || "";
    if (/bot|crawler|spider|preview|headless/i.test(ua)) {
      return NextResponse.json({ success: true, skipped: "bot-user-agent" });
    }
    const categoryValue = cleanText(body.category, 40);
    const category = categoryValue && ALLOWED_CATEGORIES.has(categoryValue) ? categoryValue : null;
    const label = cleanText(body.label, eventType === "archive_search" ? 80 : 120);
    const rawValue = Number(body.value);
    const value = Number.isFinite(rawValue) ? Math.max(0, Math.min(86400, Math.round(rawValue))) : null;

    await getDb()`
      INSERT INTO analytics_events (event_type, pathname, category, label, value)
      VALUES (${eventType}, ${pathname}, ${category}, ${label}, ${value})
    `;
    return NextResponse.json({ success: true, stored: true });
  } catch (error) {
    console.error("Analytics event could not be stored:", error);
    return NextResponse.json({ success: false }, { status: 503 });
  }
}

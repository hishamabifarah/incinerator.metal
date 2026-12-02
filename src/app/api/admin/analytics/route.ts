import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "../../../../lib/admin-auth";
import { getDb } from "../../../../lib/db";

export async function GET(request: NextRequest) {
  if (!(await isAdminAuthenticated())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const rawRange = request.nextUrl.searchParams.get("range") || "30";
  const days = ["7", "30", "90"].includes(rawRange) ? Number(rawRange) : 30;

  try {
    const sql = getDb();
    const since = `${days} days`;
    const [totals, countries, pages, daily, referrers, devices, recent, browsers, systems, screens, hourly, entries, exits, eventTotals, popularItems, popularBands, searches, gallery, externalLinks, duration, reactions, feedback] = await Promise.all([
      sql`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE created_at >= (DATE_TRUNC('day', NOW() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'))::int AS today FROM page_views WHERE created_at >= NOW() - (${since}::interval)`,
      sql`SELECT COALESCE(country_code, 'Unknown') AS country, COUNT(*)::int AS visits FROM page_views WHERE created_at >= NOW() - (${since}::interval) GROUP BY country_code ORDER BY visits DESC LIMIT 12`,
      sql`SELECT pathname, COUNT(*)::int AS visits FROM page_views WHERE created_at >= NOW() - (${since}::interval) GROUP BY pathname ORDER BY visits DESC LIMIT 10`,
      sql`SELECT TO_CHAR(day, 'YYYY-MM-DD') AS date, COALESCE(v.visits, 0)::int AS visits FROM generate_series(CURRENT_DATE - (${days - 1} * INTERVAL '1 day'), CURRENT_DATE, INTERVAL '1 day') AS days(day) LEFT JOIN (SELECT DATE(created_at AT TIME ZONE 'UTC') AS visit_day, COUNT(*) AS visits FROM page_views WHERE created_at >= NOW() - (${since}::interval) GROUP BY DATE(created_at AT TIME ZONE 'UTC')) v ON v.visit_day = DATE(day AT TIME ZONE 'UTC') ORDER BY day`,
      sql`SELECT COALESCE(referrer, 'Direct / unknown') AS referrer, COUNT(*)::int AS visits FROM page_views WHERE created_at >= NOW() - (${since}::interval) GROUP BY referrer ORDER BY visits DESC LIMIT 10`,
      sql`SELECT COALESCE(device_type, 'Unknown') AS device, COUNT(*)::int AS visits FROM page_views WHERE created_at >= NOW() - (${since}::interval) GROUP BY device_type ORDER BY visits DESC`,
      sql`SELECT pathname, COALESCE(country_code, 'Unknown') AS country, device_type, browser_family, os_family, screen_category, created_at FROM page_views WHERE created_at >= NOW() - (${since}::interval) ORDER BY created_at DESC LIMIT 30`,
      sql`SELECT COALESCE(browser_family, 'Unknown') AS name, COUNT(*)::int AS visits FROM page_views WHERE created_at >= NOW() - (${since}::interval) GROUP BY browser_family ORDER BY visits DESC`,
      sql`SELECT COALESCE(os_family, 'Unknown') AS name, COUNT(*)::int AS visits FROM page_views WHERE created_at >= NOW() - (${since}::interval) GROUP BY os_family ORDER BY visits DESC`,
      sql`SELECT COALESCE(screen_category, 'Unknown') AS name, COUNT(*)::int AS visits FROM page_views WHERE created_at >= NOW() - (${since}::interval) GROUP BY screen_category ORDER BY visits DESC`,
      sql`SELECT EXTRACT(HOUR FROM created_at AT TIME ZONE 'UTC')::int AS hour, COUNT(*)::int AS visits FROM page_views WHERE created_at >= NOW() - (${since}::interval) GROUP BY hour ORDER BY hour`,
      sql`SELECT pathname, COUNT(*)::int AS visits FROM page_views WHERE is_entry = TRUE AND created_at >= NOW() - (${since}::interval) GROUP BY pathname ORDER BY visits DESC LIMIT 10`,
      sql`SELECT pathname, COUNT(*)::int AS visits FROM analytics_events WHERE event_type = 'page_exit' AND created_at >= NOW() - (${since}::interval) GROUP BY pathname ORDER BY visits DESC LIMIT 10`,
      sql`SELECT event_type, COUNT(*)::int AS events FROM analytics_events WHERE created_at >= NOW() - (${since}::interval) GROUP BY event_type ORDER BY events DESC`,
      sql`SELECT COALESCE(label, pathname) AS title, COALESCE(category, 'other') AS category, COUNT(*)::int AS views FROM analytics_events WHERE event_type IN ('archive_item_view', 'cup_open') AND created_at >= NOW() - (${since}::interval) GROUP BY label, pathname, category ORDER BY views DESC LIMIT 12`,
      sql`SELECT label AS band, COUNT(*)::int AS appearances FROM analytics_events WHERE event_type = 'band_mention_view' AND created_at >= NOW() - (${since}::interval) GROUP BY label ORDER BY appearances DESC LIMIT 15`,
      sql`SELECT label AS term, COUNT(*)::int AS searches, COUNT(*) FILTER (WHERE value = 0)::int AS zero_results FROM analytics_events WHERE event_type = 'archive_search' AND created_at >= NOW() - (${since}::interval) GROUP BY label ORDER BY searches DESC LIMIT 15`,
      sql`SELECT event_type, COALESCE(label, 'Unlabelled') AS action, COALESCE(category, 'other') AS category, COUNT(*)::int AS events FROM analytics_events WHERE event_type IN ('gallery_open', 'gallery_navigation') AND created_at >= NOW() - (${since}::interval) GROUP BY event_type, label, category ORDER BY events DESC LIMIT 15`,
      sql`SELECT label AS hostname, COUNT(*)::int AS clicks FROM analytics_events WHERE event_type = 'external_link_click' AND created_at >= NOW() - (${since}::interval) GROUP BY label ORDER BY clicks DESC LIMIT 10`,
      sql`SELECT COALESCE(ROUND(AVG(value))::int, 0) AS average_seconds FROM analytics_events WHERE event_type = 'page_duration' AND value > 0 AND created_at >= NOW() - (${since}::interval)`,
      sql`SELECT reaction, COUNT(*)::int AS count FROM visitor_feedback WHERE reaction IS NOT NULL AND created_at >= NOW() - (${since}::interval) GROUP BY reaction ORDER BY count DESC`,
      sql`SELECT id, message, pathname, created_at FROM visitor_feedback WHERE message IS NOT NULL AND created_at >= NOW() - (${since}::interval) ORDER BY created_at DESC LIMIT 30`,
    ]);
    return NextResponse.json({ range: days, totals: totals[0] || { total: 0, today: 0 }, countries, pages, daily, referrers, devices, recent, browsers, systems, screens, hourly, entries, exits, eventTotals, popularItems, popularBands, searches, gallery, externalLinks, duration: duration[0] || { average_seconds: 0 }, reactions, feedback });
  } catch (error) {
    console.error("Analytics dashboard query failed:", error);
    return NextResponse.json({ error: "Analytics database is not ready. Check DATABASE_URL and analytics schema setup." }, { status: 503 });
  }
}

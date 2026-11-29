import { NextRequest, NextResponse } from "next/server";
import { getDb } from "../../../../lib/db";
import { ensureAnalyticsSchema } from "../../../../lib/analytics-schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const REPORT_RECIPIENT = "incineratormetal@gmail.com";

type CountRow = { visits: number };
type CountryRow = { country: string; visits: number };
type PageRow = { pathname: string; visits: number };
type DailyRow = { date: string; visits: number };
type ReferrerRow = { referrer: string; visits: number };
type DeviceRow = { device: string; visits: number };
type RecentRow = {
  pathname: string;
  country: string;
  device_type: string | null;
  browser_family: string | null;
  os_family: string | null;
  screen_category: string | null;
  referrer: string | null;
  created_at: string;
};

function escapeHtml(value: unknown) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function tableRows(
  rows: Array<Record<string, unknown>>,
  firstKey: string,
  secondKey: string
) {
  if (!rows.length) {
    return `<tr><td colspan="2" style="padding:12px;color:#888">No data recorded</td></tr>`;
  }

  return rows
    .map(
      (row) => `<tr>
        <td style="padding:10px 12px;border-bottom:1px solid #292929">${escapeHtml(row[firstKey])}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #292929;text-align:right;font-weight:700">${Number(row[secondKey] || 0).toLocaleString("en-US")}</td>
      </tr>`
    )
    .join("");
}

function section(title: string, content: string) {
  return `<section style="margin:28px 0">
    <h2 style="margin:0 0 12px;font-size:17px;color:#f4f4f4;font-weight:700">${title}</h2>
    ${content}
  </section>`;
}

function dataTable(
  rows: Array<Record<string, unknown>>,
  firstHeading: string,
  secondHeading: string,
  firstKey: string,
  secondKey: string
) {
  return `<table role="presentation" style="width:100%;border-collapse:collapse;font-size:13px;color:#ddd">
    <thead><tr>
      <th style="padding:10px 12px;text-align:left;color:#999;border-bottom:1px solid #444;font-size:10px;letter-spacing:.08em">${firstHeading}</th>
      <th style="padding:10px 12px;text-align:right;color:#999;border-bottom:1px solid #444;font-size:10px;letter-spacing:.08em">${secondHeading}</th>
    </tr></thead>
    <tbody>${tableRows(rows, firstKey, secondKey)}</tbody>
  </table>`;
}

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");

  if (!secret || authorization !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const resendApiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.REPORT_FROM_EMAIL;

  if (!resendApiKey || !fromEmail) {
    return NextResponse.json(
      { error: "RESEND_API_KEY and REPORT_FROM_EMAIL must be configured." },
      { status: 503 }
    );
  }

  try {
    const now = new Date();
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
    const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const startIso = start.toISOString();
    const endIso = end.toISOString();
    const periodLabel = start.toLocaleString("en-US", {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    });

    await ensureAnalyticsSchema();
    const sql = getDb();

    const [
      totals, countries, pages, daily, referrers, devices, recent,
      engagement, archiveItems, bands, searches, gallery, browsers, systems, screens, hourly, entries, exits, externalLinks, duration,
    ] = await Promise.all([
      sql`
        SELECT COUNT(*)::int AS visits
        FROM page_views
        WHERE created_at >= ${startIso}::timestamptz
          AND created_at < ${endIso}::timestamptz
      `,
      sql`
        SELECT COALESCE(country_code, 'Unknown') AS country, COUNT(*)::int AS visits
        FROM page_views
        WHERE created_at >= ${startIso}::timestamptz
          AND created_at < ${endIso}::timestamptz
        GROUP BY country_code
        ORDER BY visits DESC
      `,
      sql`
        SELECT pathname, COUNT(*)::int AS visits
        FROM page_views
        WHERE created_at >= ${startIso}::timestamptz
          AND created_at < ${endIso}::timestamptz
        GROUP BY pathname
        ORDER BY visits DESC
      `,
      sql`
        SELECT TO_CHAR(day, 'YYYY-MM-DD') AS date, COALESCE(v.visits, 0)::int AS visits
        FROM generate_series(
          ${startIso}::timestamptz,
          (${endIso}::timestamptz - INTERVAL '1 day'),
          INTERVAL '1 day'
        ) AS days(day)
        LEFT JOIN (
          SELECT DATE(created_at AT TIME ZONE 'UTC') AS visit_day, COUNT(*) AS visits
          FROM page_views
          WHERE created_at >= ${startIso}::timestamptz
            AND created_at < ${endIso}::timestamptz
          GROUP BY DATE(created_at)
        ) v ON v.visit_day = DATE(day AT TIME ZONE 'UTC')
        ORDER BY day
      `,
      sql`
        SELECT COALESCE(referrer, 'Direct / unknown') AS referrer, COUNT(*)::int AS visits
        FROM page_views
        WHERE created_at >= ${startIso}::timestamptz
          AND created_at < ${endIso}::timestamptz
        GROUP BY referrer
        ORDER BY visits DESC
      `,
      sql`
        SELECT COALESCE(device_type, 'Unknown') AS device, COUNT(*)::int AS visits
        FROM page_views
        WHERE created_at >= ${startIso}::timestamptz
          AND created_at < ${endIso}::timestamptz
        GROUP BY device_type
        ORDER BY visits DESC
      `,
      sql`
        SELECT pathname, COALESCE(country_code, 'Unknown') AS country,
               device_type, browser_family, os_family, screen_category, referrer, created_at
        FROM page_views
        WHERE created_at >= ${startIso}::timestamptz
          AND created_at < ${endIso}::timestamptz
        ORDER BY created_at DESC LIMIT 20
      `,
      sql`SELECT event_type, COUNT(*)::int AS events FROM analytics_events WHERE created_at >= ${startIso}::timestamptz AND created_at < ${endIso}::timestamptz GROUP BY event_type ORDER BY events DESC`,
      sql`SELECT COALESCE(label, pathname) AS title, COALESCE(category, 'other') AS category, COUNT(*)::int AS views FROM analytics_events WHERE event_type IN ('archive_item_view', 'cup_open') AND created_at >= ${startIso}::timestamptz AND created_at < ${endIso}::timestamptz GROUP BY label, pathname, category ORDER BY views DESC`,
      sql`SELECT label AS band, COUNT(*)::int AS appearances FROM analytics_events WHERE event_type = 'band_mention_view' AND created_at >= ${startIso}::timestamptz AND created_at < ${endIso}::timestamptz GROUP BY label ORDER BY appearances DESC`,
      sql`SELECT label AS term, COUNT(*)::int AS searches, COUNT(*) FILTER (WHERE value = 0)::int AS zero_results FROM analytics_events WHERE event_type = 'archive_search' AND created_at >= ${startIso}::timestamptz AND created_at < ${endIso}::timestamptz GROUP BY label ORDER BY searches DESC`,
      sql`SELECT event_type, COALESCE(label, 'Unlabelled') AS action, COALESCE(category, 'other') AS category, COUNT(*)::int AS events FROM analytics_events WHERE event_type IN ('gallery_open', 'gallery_navigation') AND created_at >= ${startIso}::timestamptz AND created_at < ${endIso}::timestamptz GROUP BY event_type, label, category ORDER BY events DESC`,
      sql`SELECT COALESCE(browser_family, 'Unknown') AS browser, COUNT(*)::int AS visits FROM page_views WHERE created_at >= ${startIso}::timestamptz AND created_at < ${endIso}::timestamptz GROUP BY browser_family ORDER BY visits DESC`,
      sql`SELECT COALESCE(os_family, 'Unknown') AS system, COUNT(*)::int AS visits FROM page_views WHERE created_at >= ${startIso}::timestamptz AND created_at < ${endIso}::timestamptz GROUP BY os_family ORDER BY visits DESC`,
      sql`SELECT COALESCE(screen_category, 'Unknown') AS screen, COUNT(*)::int AS visits FROM page_views WHERE created_at >= ${startIso}::timestamptz AND created_at < ${endIso}::timestamptz GROUP BY screen_category ORDER BY visits DESC`,
      sql`SELECT EXTRACT(HOUR FROM created_at AT TIME ZONE 'UTC')::int AS hour, COUNT(*)::int AS visits FROM page_views WHERE created_at >= ${startIso}::timestamptz AND created_at < ${endIso}::timestamptz GROUP BY hour ORDER BY hour`,
      sql`SELECT pathname, COUNT(*)::int AS visits FROM page_views WHERE is_entry = TRUE AND created_at >= ${startIso}::timestamptz AND created_at < ${endIso}::timestamptz GROUP BY pathname ORDER BY visits DESC`,
      sql`SELECT pathname, COUNT(*)::int AS visits FROM analytics_events WHERE event_type = 'page_exit' AND created_at >= ${startIso}::timestamptz AND created_at < ${endIso}::timestamptz GROUP BY pathname ORDER BY visits DESC`,
      sql`SELECT label AS hostname, COUNT(*)::int AS clicks FROM analytics_events WHERE event_type = 'external_link_click' AND created_at >= ${startIso}::timestamptz AND created_at < ${endIso}::timestamptz GROUP BY label ORDER BY clicks DESC`,
      sql`SELECT COALESCE(ROUND(AVG(value))::int, 0) AS average_seconds FROM analytics_events WHERE event_type = 'page_duration' AND value > 0 AND created_at >= ${startIso}::timestamptz AND created_at < ${endIso}::timestamptz`,
    ]);

    const totalVisits = Number((totals[0] as CountRow | undefined)?.visits || 0);
    const countryRows = countries as CountryRow[];
    const pageRows = pages as PageRow[];
    const dailyRows = daily as DailyRow[];
    const referrerRows = referrers as ReferrerRow[];
    const deviceRows = devices as DeviceRow[];
    const recentRows = recent as RecentRow[];
    const engagementRows = engagement as Array<Record<string, unknown>>;
    const archiveRows = archiveItems as Array<Record<string, unknown>>;
    const bandRows = bands as Array<Record<string, unknown>>;
    const searchRows = searches as Array<Record<string, unknown>>;
    const galleryRows = gallery as Array<Record<string, unknown>>;
    const browserRows = browsers as Array<Record<string, unknown>>;
    const systemRows = systems as Array<Record<string, unknown>>;
    const screenRows = screens as Array<Record<string, unknown>>;
    const hourlyRows = hourly as Array<Record<string, unknown>>;
    const externalRows = externalLinks as Array<Record<string, unknown>>;
    const durationSeconds = Number((duration[0] as { average_seconds?: number } | undefined)?.average_seconds || 0);
    const entryRows = entries as PageRow[];
    const exitRows = exits as PageRow[];

    const statCard = (label: string, value: string | number) => `
      <td style="width:33.33%;padding:16px;background:#171717;border:1px solid #303030">
        <div style="font-size:10px;color:#aaa;letter-spacing:.08em">${label}</div>
        <div style="margin-top:8px;font-size:25px;line-height:1.1;color:#fff;font-weight:800">${value}</div>
      </td>`;

    const dailyTable = dataTable(
      dailyRows as unknown as Array<Record<string, unknown>>,
      "DATE (UTC)",
      "PAGE VIEWS",
      "date",
      "visits"
    );

    const recentTable = `<div style="overflow-x:auto">
      <table role="presentation" style="width:100%;border-collapse:collapse;font-size:12px;color:#ddd">
        <thead><tr>
          <th style="padding:10px;text-align:left;color:#999;border-bottom:1px solid #444">PAGE</th>
          <th style="padding:10px;text-align:left;color:#999;border-bottom:1px solid #444">COUNTRY</th>
          <th style="padding:10px;text-align:left;color:#999;border-bottom:1px solid #444">DEVICE</th>
          <th style="padding:10px;text-align:left;color:#999;border-bottom:1px solid #444">BROWSER / OS</th>
          <th style="padding:10px;text-align:left;color:#999;border-bottom:1px solid #444">TIME (UTC)</th>
        </tr></thead>
        <tbody>${recentRows.length ? recentRows.map((item) => `<tr>
          <td style="padding:9px 10px;border-bottom:1px solid #292929">${escapeHtml(item.pathname)}</td>
          <td style="padding:9px 10px;border-bottom:1px solid #292929">${escapeHtml(item.country)}</td>
          <td style="padding:9px 10px;border-bottom:1px solid #292929">${escapeHtml(item.device_type || "Unknown")}</td>
          <td style="padding:9px 10px;border-bottom:1px solid #292929">${escapeHtml(item.browser_family || "Unknown")} / ${escapeHtml(item.os_family || "Unknown")}</td>
          <td style="padding:9px 10px;border-bottom:1px solid #292929;white-space:nowrap">${escapeHtml(new Date(item.created_at).toISOString().replace("T", " ").slice(0, 16))}</td>
        </tr>`).join("") : `<tr><td colspan="5" style="padding:12px;color:#888">No page views recorded</td></tr>`}</tbody>
      </table>
    </div>`;

    const searchTable = `<table role="presentation" style="width:100%;border-collapse:collapse;font-size:13px;color:#ddd">
      <thead><tr><th style="padding:10px 12px;text-align:left;color:#999;border-bottom:1px solid #444">SEARCH TERM</th><th style="padding:10px 12px;text-align:right;color:#999;border-bottom:1px solid #444">SEARCHES</th><th style="padding:10px 12px;text-align:right;color:#999;border-bottom:1px solid #444">NO RESULTS</th></tr></thead>
      <tbody>${searchRows.length ? searchRows.map((row) => `<tr><td style="padding:10px 12px;border-bottom:1px solid #292929">${escapeHtml(row.term)}</td><td style="padding:10px 12px;text-align:right;border-bottom:1px solid #292929">${Number(row.searches || 0)}</td><td style="padding:10px 12px;text-align:right;border-bottom:1px solid #292929">${Number(row.zero_results || 0)}</td></tr>`).join("") : `<tr><td colspan="3" style="padding:12px;color:#888">No archive searches recorded</td></tr>`}</tbody>
    </table>`;

    const html = `<!doctype html>
      <html><body style="margin:0;padding:28px 12px;background:#090909;font-family:Arial,Helvetica,sans-serif;color:#eee">
        <main style="max-width:760px;margin:0 auto;padding:28px;background:#101010;border:1px solid #303030">
          <p style="margin:0;color:#f0444b;font-size:10px;letter-spacing:.18em;font-weight:700">INCINERATOR / PRIVATE AREA</p>
          <h1 style="margin:12px 0 5px;font-size:28px;color:#fff">Monthly analytics report<span style="color:#f0444b">.</span></h1>
          <p style="margin:0;color:#aaa;font-size:13px">${escapeHtml(periodLabel)} · Previous calendar month · All times in UTC</p>

          <table role="presentation" style="width:100%;margin-top:24px;border-collapse:separate;border-spacing:6px">
            <tr>
              ${statCard("TOTAL PAGE VIEWS", totalVisits.toLocaleString("en-US"))}
              ${statCard("COUNTRIES", countryRows.filter((row) => row.country !== "Unknown").length)}
              ${statCard("UNIQUE PAGES", pageRows.length)}
            </tr>
          </table>

          ${section("Daily page views", dailyTable)}
          ${section("Countries", dataTable(countryRows as unknown as Array<Record<string, unknown>>, "COUNTRY", "PAGE VIEWS", "country", "visits"))}
          ${section("Popular pages", dataTable(pageRows as unknown as Array<Record<string, unknown>>, "PAGE", "PAGE VIEWS", "pathname", "visits"))}
          ${section("Traffic sources", dataTable(referrerRows as unknown as Array<Record<string, unknown>>, "REFERRER", "PAGE VIEWS", "referrer", "visits"))}
          ${section("Devices", dataTable(deviceRows as unknown as Array<Record<string, unknown>>, "DEVICE", "PAGE VIEWS", "device", "visits"))}
          ${section("Browser families", dataTable(browserRows, "BROWSER", "PAGE VIEWS", "browser", "visits"))}
          ${section("Operating systems", dataTable(systemRows, "SYSTEM", "PAGE VIEWS", "system", "visits"))}
          ${section("Screen categories", dataTable(screenRows, "SCREEN", "PAGE VIEWS", "screen", "visits"))}
          ${section("Visits by hour (UTC)", dataTable(hourlyRows, "HOUR", "PAGE VIEWS", "hour", "visits"))}
          ${section("Average active page time", `<p style="color:#ddd;font-size:14px">${durationSeconds < 60 ? `${durationSeconds} seconds` : `${Math.floor(durationSeconds / 60)}m ${durationSeconds % 60}s`}</p>`)}
          ${section("External links", dataTable(externalRows, "HOSTNAME", "CLICKS", "hostname", "clicks"))}
          ${section("Landing pages · direct / external referrer", dataTable(entryRows as unknown as Array<Record<string, unknown>>, "PAGE", "ENTRIES", "pathname", "visits"))}
          ${section("Exit-page signals · browser unloads", dataTable(exitRows as unknown as Array<Record<string, unknown>>, "PAGE", "EXITS", "pathname", "visits"))}
          ${section("Engagement events", dataTable(engagementRows, "EVENT", "COUNT", "event_type", "events"))}
          ${section("Most viewed archive entries", dataTable(archiveRows, "ENTRY", "VIEWS", "title", "views"))}
          ${section("Bands featured on viewed event pages", dataTable(bandRows, "BAND", "APPEARANCES", "band", "appearances"))}
          ${section("Archive searches · zero-result searches included", searchTable)}
          ${section("Gallery activity", dataTable(galleryRows, "ACTION", "EVENTS", "action", "events"))}
          ${section("Recent page views · latest 20 for this month", recentTable)}

          <p style="margin:30px 0 0;padding-top:16px;border-top:1px solid #303030;color:#777;font-size:11px;line-height:1.6">
            Generated automatically from INCINERATOR aggregate analytics. The analytics database stores no IP addresses, exact locations, raw user-agent strings, fingerprints, or persistent visitor identifiers. Search terms are limited to the archive search field.
          </p>
        </main>
      </body></html>`;

    const emailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [REPORT_RECIPIENT],
        subject: `INCINERATOR monthly analytics — ${periodLabel}`,
        html,
      }),
    });

    const emailResult = await emailResponse.json();

    if (!emailResponse.ok) {
      console.error("Monthly analytics email failed:", emailResult);
      return NextResponse.json(
        { error: "The report was generated, but Resend could not send the email." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      recipient: REPORT_RECIPIENT,
      period: periodLabel,
      totalPageViews: totalVisits,
      emailId: emailResult.id,
    });
  } catch (error) {
    console.error("Monthly analytics report failed:", error);
    return NextResponse.json(
      { error: "Could not generate the monthly analytics report." },
      { status: 500 }
    );
  }
}

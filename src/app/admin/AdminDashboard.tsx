"use client";
import type { ReactNode } from "react";
import { useCallback, useEffect, useState } from "react";

type MetricRow = { band?: string; appearances?: number; name?: string; country?: string; device?: string; referrer?: string; pathname?: string; title?: string; category?: string; term?: string; hostname?: string; action?: string; event_type?: string; date?: string; hour?: number; visits?: number; events?: number; views?: number; searches?: number; zero_results?: number; clicks?: number; average_seconds?: number; message?: string; id?: number; created_at?: string; reaction?: string; count?: number };
type Analytics = {
  range: number;
  totals: { total: number; today: number };
  countries: MetricRow[]; pages: MetricRow[]; daily: { date: string; visits: number }[];
  referrers: MetricRow[]; devices: MetricRow[];
  recent: { pathname: string; country: string; device_type: string; browser_family: string; os_family: string; screen_category: string; created_at: string }[];
  browsers: MetricRow[]; systems: MetricRow[]; screens: MetricRow[]; hourly: MetricRow[];
  entries: MetricRow[]; exits: MetricRow[]; eventTotals: MetricRow[]; popularItems: MetricRow[]; popularBands: MetricRow[];
  searches: MetricRow[]; gallery: MetricRow[]; externalLinks: MetricRow[]; duration: { average_seconds: number }; reactions: MetricRow[]; feedback: MetricRow[];
};
function countryName(code: string) {
  if (code === "Unknown") return "Unknown";
  try { return new Intl.DisplayNames(["en"], { type: "region" }).of(code) || code; }
  catch { return code; }
}
function MetricList({ rows, labelKey, valueKey, empty = "No data recorded yet." }: { rows: MetricRow[]; labelKey: keyof MetricRow; valueKey: keyof MetricRow; empty?: string }) {
  return <div className="admin-list">{rows.length ? rows.map((item, index) => <div className="admin-list-row" key={`${String(item[labelKey])}-${index}`}><span className="admin-path">{String(item[labelKey] ?? "Unknown")}</span><strong>{Number(item[valueKey] ?? 0).toLocaleString()}</strong></div>) : <p className="admin-empty">{empty}</p>}</div>;
}
function AdminCard({ title, eyebrow, children, className = "" }: { title: string; eyebrow: string; children: ReactNode; className?: string }) {
  return <article className={`admin-card ${className}`}><div className="admin-card-heading"><h2>{title}</h2><span>{eyebrow}</span></div>{children}</article>;
}

export default function AdminDashboard() {
  const [range, setRange] = useState("30"); const [data, setData] = useState<Analytics | null>(null); const [error, setError] = useState(""); const [loading, setLoading] = useState(true);
  const load = useCallback(async () => { setLoading(true); setError(""); try { const response = await fetch(`/api/admin/analytics?range=${range}`, { cache: "no-store" }); if (response.status === 401) { window.location.href = "/admin/login"; return; } const result = await response.json(); if (!response.ok) throw new Error(result.error || "Could not load analytics."); setData(result); } catch (err) { setError(err instanceof Error ? err.message : "Could not load analytics."); } finally { setLoading(false); } }, [range]);
  useEffect(() => { void load(); }, [load]);
  async function logout() { await fetch("/api/admin/logout", { method: "POST" }); window.location.href = "/admin/login"; }
  const maxDaily = Math.max(1, ...(data?.daily.map((item) => item.visits) || [1]));
  const maxHour = Math.max(1, ...(data?.hourly.map((item) => Number(item.visits || 0)) || [1]));
  const formatDuration = (seconds: number) => seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  return <main className="admin-shell">
    <header className="admin-header"><div><p className="eyebrow">INCINERATOR / PRIVATE AREA</p><h1>Visitor analytics<span>.</span></h1><p className="admin-muted">Aggregate insights into how the archive is explored. No visitor profiles.</p></div><div className="admin-header-actions"><select aria-label="Analytics date range" value={range} onChange={(event) => setRange(event.target.value)}><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></select><button className="admin-logout" onClick={logout}>Log out</button></div></header>
    {error ? <div className="admin-alert" role="alert">{error}</div> : null}{loading && !data ? <p className="admin-muted">Loading visitor data…</p> : null}
    {data ? <>
      <section className="admin-stats-grid">
        <article className="admin-stat"><span>PAGE VIEWS / {data.range} DAYS</span><strong>{data.totals.total.toLocaleString()}</strong></article>
        <article className="admin-stat"><span>PAGE VIEWS TODAY</span><strong>{data.totals.today.toLocaleString()}</strong></article>
        <article className="admin-stat"><span>ENGAGEMENT EVENTS</span><strong>{data.eventTotals.reduce((sum, row) => sum + Number(row.events || 0), 0).toLocaleString()}</strong></article>
        <article className="admin-stat"><span>AVG. ACTIVE PAGE TIME</span><strong className="admin-stat-text">{formatDuration(Number(data.duration.average_seconds || 0))}</strong></article>
      </section>
      <section className="admin-content-grid">
        <AdminCard title="Visits over time" eyebrow="DAILY PAGE VIEWS"><div className="admin-bars">{data.daily.map((item) => <div className="admin-bar-column" key={item.date} title={`${item.date}: ${item.visits}`}><div className="admin-bar" style={{ height: `${Math.max(3, item.visits / maxDaily * 100)}%` }} /><small>{item.date.slice(8)}</small></div>)}</div></AdminCard>
        <AdminCard title="Countries" eyebrow="AGGREGATED LOCATION"><MetricList rows={data.countries.map((item) => ({ ...item, country: countryName(item.country || "Unknown") }))} labelKey="country" valueKey="visits" /></AdminCard>
        <AdminCard title="Popular pages" eyebrow="MOST VIEWED"><MetricList rows={data.pages} labelKey="pathname" valueKey="visits" /></AdminCard>
        <AdminCard title="Landing pages" eyebrow="NO SAME-SITE REFERRER"><MetricList rows={data.entries} labelKey="pathname" valueKey="visits" /></AdminCard>
        <AdminCard title="Exit-page signals" eyebrow="BROWSER PAGE UNLOADS"><MetricList rows={data.exits} labelKey="pathname" valueKey="visits" /></AdminCard>
        <AdminCard title="Traffic sources" eyebrow="REFERRER HOSTNAMES"><MetricList rows={data.referrers} labelKey="referrer" valueKey="visits" /></AdminCard>
        <AdminCard title="Devices" eyebrow="DEVICE CATEGORY"><MetricList rows={data.devices} labelKey="device" valueKey="visits" /></AdminCard>
        <AdminCard title="Browsers" eyebrow="BROWSER FAMILY"><MetricList rows={data.browsers} labelKey="name" valueKey="visits" /></AdminCard>
        <AdminCard title="Operating systems" eyebrow="OS FAMILY"><MetricList rows={data.systems} labelKey="name" valueKey="visits" /></AdminCard>
        <AdminCard title="Screen categories" eyebrow="APPROXIMATE WIDTH"><MetricList rows={data.screens} labelKey="name" valueKey="visits" /></AdminCard>
        <AdminCard title="Visits by hour" eyebrow="UTC · AGGREGATED"><div className="admin-bars admin-hour-bars">{Array.from({ length: 24 }, (_, hour) => { const count = Number(data.hourly.find((item) => Number(item.hour) === hour)?.visits || 0); return <div className="admin-bar-column" key={hour} title={`${String(hour).padStart(2, "0")}:00 UTC · ${count}`}><div className="admin-bar" style={{ height: `${Math.max(3, count / maxHour * 100)}%` }} /><small>{hour % 3 === 0 ? String(hour).padStart(2, "0") : ""}</small></div>; })}</div></AdminCard>
        <AdminCard title="Popular archive entries" eyebrow="FESTIVALS · VINYL · SHIRTS"><MetricList rows={data.popularItems} labelKey="title" valueKey="views" /></AdminCard>
        <AdminCard title="Bands featured" eyebrow="ON VIEWED FESTIVAL / CONCERT PAGES"><MetricList rows={data.popularBands} labelKey="band" valueKey="appearances" /></AdminCard>
        <AdminCard title="Search terms" eyebrow="ARCHIVE SEARCHES"><div className="admin-list">{data.searches.length ? data.searches.map((item, index) => <div className="admin-list-row admin-search-row" key={`${item.term}-${index}`}><span className="admin-path">{item.term}</span><strong>{item.searches} <small>{item.zero_results} no results</small></strong></div>) : <p className="admin-empty">No archive searches yet.</p>}</div></AdminCard>
        <AdminCard title="Gallery activity" eyebrow="IMAGE OPENS & NAVIGATION"><div className="admin-list">{data.gallery.length ? data.gallery.map((item, index) => <div className="admin-list-row" key={`${item.event_type}-${item.action}-${index}`}><span className="admin-path">{item.event_type === "gallery_open" ? "Image opened" : "Gallery navigation"} · {item.action} <small>({item.category})</small></span><strong>{item.events}</strong></div>) : <p className="admin-empty">No gallery activity yet.</p>}</div></AdminCard>
        <AdminCard title="External links" eyebrow="OUTBOUND HOSTNAMES"><MetricList rows={data.externalLinks} labelKey="hostname" valueKey="clicks" /></AdminCard>
        <AdminCard title="Visitor reactions" eyebrow="FREE ONE-CLICK FEEDBACK">
          <MetricList rows={data.reactions.map((item) => ({ ...item, action: item.reaction === "loved_it" ? "Loved it" : item.reaction === "great_collection" ? "Great collection" : item.reaction === "keep_it_metal" ? "Keep it metal" : item.reaction }))} labelKey="action" valueKey="count" empty="No reactions yet." />
        </AdminCard>
        <AdminCard title="Visitor messages" eyebrow="LATEST FEEDBACK" className="admin-recent-card">
          <div className="admin-feedback-messages">
            {data.feedback.length ? data.feedback.map((item) => (
              <article className="admin-feedback-message" key={item.id}>
                <p>{item.message}</p>
                <div><span>{item.pathname}</span><time>{item.created_at ? new Date(item.created_at).toLocaleString() : ""}</time></div>
              </article>
            )) : <p className="admin-empty">No written feedback yet.</p>}
          </div>
        </AdminCard>
        <AdminCard title="Event breakdown" eyebrow="INTERACTIONS"><div className="admin-list">{data.eventTotals.map((item) => <div className="admin-list-row" key={item.event_type}><span className="admin-path">{item.event_type?.replaceAll("_", " ")}</span><strong>{item.events}</strong></div>)}</div></AdminCard>
        <AdminCard title="Recent page views" eyebrow="LATEST 30 EVENTS" className="admin-recent-card"><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>PAGE</th><th>COUNTRY</th><th>DEVICE</th><th>BROWSER / OS</th><th>TIME</th></tr></thead><tbody>{data.recent.map((item, index) => <tr key={`${item.created_at}-${index}`}><td>{item.pathname}</td><td>{countryName(item.country)}</td><td>{item.device_type || "—"}</td><td>{item.browser_family || "—"} / {item.os_family || "—"}</td><td>{new Date(item.created_at).toLocaleString()}</td></tr>)}</tbody></table></div></AdminCard>
      </section>
      <p className="admin-footnote">Privacy-conscious, aggregate analytics. The analytics database stores no IP addresses, exact locations, raw user-agent strings, fingerprints, or persistent visitor identifiers. Screen size is grouped into broad categories; external referrers are reduced to hostnames. Feedback messages are submitted without names or email addresses.</p>
    </> : null}
  </main>;
}

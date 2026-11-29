export type AnalyticsEvent = {
  eventType: string;
  pathname?: string;
  category?: string;
  label?: string;
  value?: number;
};

export function trackAnalyticsEvent(event: AnalyticsEvent) {
  if (typeof window === "undefined" || process.env.NODE_ENV !== "production") return;
  const payload = JSON.stringify(event);
  try {
    void fetch("/api/analytics/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // Analytics must never interrupt the archive experience.
  }
}

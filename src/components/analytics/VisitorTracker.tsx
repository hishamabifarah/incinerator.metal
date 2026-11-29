"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { trackAnalyticsEvent } from "../../lib/analytics-client";

export default function VisitorTracker() {
  const pathname = usePathname();
  const firstPage = useRef(true);

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin") || pathname.startsWith("/api") || process.env.NODE_ENV !== "production") return;
    let activeMilliseconds = 0;
    let resumedAt = document.visibilityState === "visible" ? performance.now() : 0;
    const pauseActiveTime = () => {
      if (resumedAt) activeMilliseconds += performance.now() - resumedAt;
      resumedAt = 0;
    };
    const resumeActiveTime = () => {
      if (!resumedAt && document.visibilityState === "visible") resumedAt = performance.now();
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") pauseActiveTime();
      else resumeActiveTime();
    };
    const currentPath = pathname;
    let isExternalEntry = !document.referrer;
    if (document.referrer) { try { isExternalEntry = new URL(document.referrer).origin !== window.location.origin; } catch { isExternalEntry = true; } }
    const isEntry = firstPage.current && isExternalEntry;
    firstPage.current = false;
    const width = window.innerWidth;
    const screenCategory = width < 640 ? "compact" : width < 1200 ? "standard" : "wide";

    fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pathname: currentPath, isEntry, screenCategory }),
      keepalive: true,
    }).catch(() => undefined);

    let durationSent = false;
    const sendDuration = () => {
      if (durationSent) return;
      durationSent = true;
      pauseActiveTime();
      const seconds = Math.round(activeMilliseconds / 1000);
      if (seconds > 0) trackAnalyticsEvent({ eventType: "page_duration", pathname: currentPath, value: seconds });
    };
    const handlePageHide = () => {
      trackAnalyticsEvent({ eventType: "page_exit", pathname: currentPath });
      sendDuration();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pagehide", handlePageHide, { once: true });
    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      sendDuration();
    };
  }, [pathname]);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    const handleClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      try {
        const destination = new URL(anchor.href);
        if ((destination.protocol === "http:" || destination.protocol === "https:") && destination.origin !== window.location.origin) {
          trackAnalyticsEvent({ eventType: "external_link_click", pathname: window.location.pathname, label: destination.hostname });
        }
      } catch { /* Ignore malformed links. */ }
    };
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  return null;
}

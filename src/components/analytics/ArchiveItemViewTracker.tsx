"use client";

import { useEffect } from "react";
import { trackAnalyticsEvent } from "../../lib/analytics-client";

export default function ArchiveItemViewTracker({
  pathname,
  category,
  title,
}: {
  pathname: string;
  category: string;
  title: string;
}) {
  useEffect(() => {
    trackAnalyticsEvent({ eventType: "archive_item_view", pathname, category, label: title });
  }, [pathname, category, title]);
  return null;
}

export function BandMentionsTracker({ pathname, bands }: { pathname: string; bands: string[] }) {
  useEffect(() => {
    bands.forEach((band) => trackAnalyticsEvent({ eventType: "band_mention_view", pathname, category: "seen-live", label: band }));
  }, [pathname, bands]);
  return null;
}

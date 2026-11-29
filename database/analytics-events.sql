-- Run once in the Neon SQL Editor. The application also attempts these
-- idempotent migrations automatically when the analytics API is first used.
ALTER TABLE page_views
  ADD COLUMN IF NOT EXISTS browser_family TEXT,
  ADD COLUMN IF NOT EXISTS os_family TEXT,
  ADD COLUMN IF NOT EXISTS screen_category TEXT,
  ADD COLUMN IF NOT EXISTS is_entry BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS analytics_events (
  id BIGSERIAL PRIMARY KEY,
  event_type TEXT NOT NULL,
  pathname TEXT NOT NULL,
  category TEXT,
  label TEXT,
  value INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS analytics_events_created_at_idx ON analytics_events (created_at);
CREATE INDEX IF NOT EXISTS analytics_events_type_created_at_idx ON analytics_events (event_type, created_at);

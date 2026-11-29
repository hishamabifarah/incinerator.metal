import { getDb } from "./db";

let schemaReady: Promise<void> | null = null;

/** Creates the event table and adds privacy-conscious dimensions to existing page_views. */
export function ensureAnalyticsSchema() {
  if (!schemaReady) {
    schemaReady = (async () => {
      const sql = getDb();
      await sql`
        ALTER TABLE page_views
          ADD COLUMN IF NOT EXISTS browser_family TEXT,
          ADD COLUMN IF NOT EXISTS os_family TEXT,
          ADD COLUMN IF NOT EXISTS screen_category TEXT,
          ADD COLUMN IF NOT EXISTS is_entry BOOLEAN NOT NULL DEFAULT FALSE
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS analytics_events (
          id BIGSERIAL PRIMARY KEY,
          event_type TEXT NOT NULL,
          pathname TEXT NOT NULL,
          category TEXT,
          label TEXT,
          value INTEGER,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`CREATE INDEX IF NOT EXISTS analytics_events_created_at_idx ON analytics_events (created_at)`;
      await sql`CREATE INDEX IF NOT EXISTS analytics_events_type_created_at_idx ON analytics_events (event_type, created_at)`;
    })().catch((error) => {
      schemaReady = null;
      throw error;
    });
  }
  return schemaReady;
}

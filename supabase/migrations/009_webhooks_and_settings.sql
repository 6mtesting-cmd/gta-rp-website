-- Webhooks (admin-configured Discord webhooks fired on app events) + site
-- settings (DB-backed config: branding, maintenance mode). Run AFTER 001..008.
-- All tables are RLS-locked; the app reads/writes via the service-role key.

-- ============================================================
-- Webhooks
-- ============================================================
-- An admin-configured Discord webhook. `events` is a JSON array of event keys
-- (see lib/webhooks: "application.submitted" | "application.accepted" | ...).
CREATE TABLE IF NOT EXISTS webhooks (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  events JSONB NOT NULL DEFAULT '[]'::jsonb,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_webhooks_enabled ON webhooks(enabled);

ALTER TABLE webhooks ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- Site settings (key/value)
-- ============================================================
-- Admin-editable config stored in the DB so it can change without a redeploy.
-- e.g. key='maintenance_mode' value='true', key='site_tagline' value='...'.
CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;

-- Deploy-generated and future manual community updates (shown on /updates).
-- Static seed posts remain in src/lib/site-updates.ts; deploy posts land here.

CREATE TABLE IF NOT EXISTS site_updates (
  id BIGSERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  date DATE NOT NULL,
  summary TEXT NOT NULL,
  body JSONB NOT NULL DEFAULT '[]'::jsonb,
  deploy_sha TEXT UNIQUE,
  source TEXT NOT NULL DEFAULT 'deploy'
    CHECK (source IN ('deploy', 'manual')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_site_updates_date ON site_updates (date DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_site_updates_source ON site_updates (source, created_at DESC);

ALTER TABLE site_updates ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS applications (
  id BIGSERIAL PRIMARY KEY,
  discord_username TEXT NOT NULL,
  discord_id TEXT NOT NULL,
  in_game_name TEXT NOT NULL,
  age TEXT NOT NULL,
  timezone TEXT NOT NULL,
  hours_per_week TEXT NOT NULL,
  role TEXT NOT NULL,
  experience TEXT NOT NULL,
  why_staff TEXT NOT NULL,
  scenarios_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  discord_message_id TEXT,
  reviewed_by TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Every Discord user who signs in gets a row here (not just reviewers). Their
-- guild roles are stored in discord_roles and refreshed on each sign-in;
-- reviewer access is derived from those roles plus DISCORD_REVIEWER_ROLE_IDS.
CREATE TABLE IF NOT EXISTS staff_users (
  id BIGSERIAL PRIMARY KEY,
  discord_id TEXT NOT NULL UNIQUE,
  discord_username TEXT NOT NULL,
  display_name TEXT NOT NULL,
  discord_roles JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_applications_created_at
  ON applications(created_at DESC);

-- Lock down the public PostgREST Data API. The app only ever talks to Supabase
-- with the service-role key, which bypasses RLS. Enabling RLS with no policies
-- means the public `anon`/`authenticated` roles get a deny-all, so applicant
-- PII can't be read, forged, or deleted through the public API.
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_users ENABLE ROW LEVEL SECURITY;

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
CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  discord_id TEXT NOT NULL UNIQUE,
  discord_username TEXT NOT NULL,
  display_name TEXT NOT NULL,
  discord_roles JSONB NOT NULL DEFAULT '[]'::jsonb,
  -- Profile fields. `image` is the Discord avatar (synced every login);
  -- `custom_image` is an optional whitelisted override. `member_since` is the
  -- community join date (defaults to first sign-in); Discord guild join date is
  -- read live from Discord, not stored.
  image TEXT,
  custom_image TEXT,
  bio TEXT,
  cover_color TEXT,
  cover_image TEXT,
  last_active TIMESTAMPTZ,
  member_since TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- One-directional follow graph (Twitter-style, not mutual).
CREATE TABLE IF NOT EXISTS follows (
  id BIGSERIAL PRIMARY KEY,
  follower_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  following_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (follower_id, following_id),
  CHECK (follower_id <> following_id)
);

CREATE INDEX IF NOT EXISTS idx_follows_following ON follows(following_id);
CREATE INDEX IF NOT EXISTS idx_follows_follower ON follows(follower_id);

CREATE INDEX IF NOT EXISTS idx_applications_created_at
  ON applications(created_at DESC);

-- Lock down the public PostgREST Data API. The app only ever talks to Supabase
-- with the service-role key, which bypasses RLS. Enabling RLS with no policies
-- means the public `anon`/`authenticated` roles get a deny-all, so applicant
-- PII can't be read, forged, or deleted through the public API.
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE follows ENABLE ROW LEVEL SECURITY;

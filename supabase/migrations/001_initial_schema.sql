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

-- Every Discord user who signs in gets a row here (not just reviewers).
-- `name` is their Discord server nickname (public handle is @discord_id).
-- `role` is their single highest staff tier (member..founder), synced at login.
-- `is_webmaster` is a DB-only permission flag (not a Discord role); webmasters
-- keep their displayed staff role but gain webmaster powers.
CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  discord_id TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  email TEXT,
  role TEXT,
  image TEXT,
  custom_image TEXT,
  bio TEXT,
  cover_color TEXT,
  cover_image TEXT,
  is_banned BOOLEAN NOT NULL DEFAULT FALSE,
  is_webmaster BOOLEAN NOT NULL DEFAULT FALSE,
  server_join_date TIMESTAMPTZ,
  last_active TIMESTAMPTZ,
  last_seen_notifications_at TIMESTAMPTZ,
  member_since TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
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

-- Generic, admin-created rosters (Staff, Police, EMS, ...). Membership is
-- explicit (added by Discord ID); a member's name/avatar is resolved live from
-- Discord at render, with the stored snapshot below as the fallback.
CREATE TABLE IF NOT EXISTS rosters (
  id BIGSERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  sort_order INT NOT NULL DEFAULT 0,
  created_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS roster_members (
  id BIGSERIAL PRIMARY KEY,
  roster_id BIGINT NOT NULL REFERENCES rosters(id) ON DELETE CASCADE,
  discord_id TEXT NOT NULL,
  display_name TEXT NOT NULL,
  image TEXT,
  rank TEXT,
  callsign TEXT,
  badge_number TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  notes TEXT,
  hidden BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INT NOT NULL DEFAULT 0,
  added_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (roster_id, discord_id)
);

CREATE INDEX IF NOT EXISTS idx_roster_members_roster ON roster_members(roster_id);

-- Seed the two rosters that replace the old Discord-derived Staff/Police views.
INSERT INTO rosters (slug, name, sort_order) VALUES
  ('staff', 'Staff', 0),
  ('police', 'Police', 1)
ON CONFLICT (slug) DO NOTHING;

CREATE INDEX IF NOT EXISTS idx_applications_created_at
  ON applications(created_at DESC);

-- Lock down the public PostgREST Data API. The app only ever talks to Supabase
-- with the service-role key, which bypasses RLS. Enabling RLS with no policies
-- means the public `anon`/`authenticated` roles get a deny-all, so applicant
-- PII can't be read, forged, or deleted through the public API.
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE rosters ENABLE ROW LEVEL SECURITY;
ALTER TABLE roster_members ENABLE ROW LEVEL SECURITY;

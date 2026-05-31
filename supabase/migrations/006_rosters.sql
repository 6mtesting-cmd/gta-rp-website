-- Run this on databases that applied 001 before rosters existed.
-- Fresh installs already include all of this. Run AFTER 005 (needs `users`).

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

INSERT INTO rosters (slug, name, sort_order) VALUES
  ('staff', 'Staff', 0),
  ('police', 'Police', 1)
ON CONFLICT (slug) DO NOTHING;

ALTER TABLE rosters ENABLE ROW LEVEL SECURITY;
ALTER TABLE roster_members ENABLE ROW LEVEL SECURITY;

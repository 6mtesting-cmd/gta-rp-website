-- Run this on databases that applied 001 before profiles/follows existed.
-- Fresh installs already include all of this.

-- The user table was originally named staff_users, but it now holds every
-- Discord user who signs in (not just reviewers), so rename it to `users`.
-- IF EXISTS makes this a no-op when the table is already `users` (fresh installs
-- or re-runs). Run after 003/004, which still target the pre-rename name.
ALTER TABLE IF EXISTS staff_users RENAME TO users;

-- Profile fields on the user table.
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS image TEXT,
  ADD COLUMN IF NOT EXISTS custom_image TEXT,
  ADD COLUMN IF NOT EXISTS bio TEXT,
  ADD COLUMN IF NOT EXISTS cover_color TEXT,
  ADD COLUMN IF NOT EXISTS cover_image TEXT,
  ADD COLUMN IF NOT EXISTS last_active TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS member_since TIMESTAMPTZ;

-- Backfill member_since for existing rows, then enforce a default going forward.
UPDATE users SET member_since = created_at WHERE member_since IS NULL;
ALTER TABLE users ALTER COLUMN member_since SET DEFAULT NOW();
ALTER TABLE users ALTER COLUMN member_since SET NOT NULL;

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

ALTER TABLE follows ENABLE ROW LEVEL SECURITY;

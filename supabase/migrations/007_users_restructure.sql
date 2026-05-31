-- Run this on databases that applied 001..006 before the users table was
-- restructured. Fresh installs already match. Run AFTER 005/006.
--
-- Changes: display_name -> name; add email/role/updated_at/is_banned/
-- is_webmaster/server_join_date/last_seen_notifications_at; drop discord_username
-- (public handle is now @discord_id) and discord_roles (replaced by `role`,
-- the single highest staff tier synced at login).

-- Rename display_name -> name (guarded so re-runs are safe).
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'display_name'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'name'
  ) THEN
    ALTER TABLE users RENAME COLUMN display_name TO name;
  END IF;
END $$;

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS role TEXT,
  ADD COLUMN IF NOT EXISTS is_banned BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS is_webmaster BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS server_join_date TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_seen_notifications_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

ALTER TABLE users DROP COLUMN IF EXISTS discord_username;
ALTER TABLE users DROP COLUMN IF EXISTS discord_roles;

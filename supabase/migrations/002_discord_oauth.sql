-- Run this only if you already applied the old email/password schema (001 with staff_users email columns).
-- Fresh installs using the updated 001_initial_schema.sql do not need this file.

ALTER TABLE staff_users ADD COLUMN IF NOT EXISTS discord_id TEXT;
ALTER TABLE staff_users ADD COLUMN IF NOT EXISTS discord_username TEXT;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'staff_users'
      AND column_name = 'email'
  ) THEN
    ALTER TABLE staff_users ALTER COLUMN email DROP NOT NULL;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'staff_users'
      AND column_name = 'password_hash'
  ) THEN
    ALTER TABLE staff_users ALTER COLUMN password_hash DROP NOT NULL;
  END IF;
END $$;

UPDATE staff_users
SET
  discord_id = COALESCE(discord_id, 'legacy-' || id::text),
  discord_username = COALESCE(discord_username, 'legacy-user-' || id::text),
  display_name = COALESCE(display_name, 'Legacy User')
WHERE discord_id IS NULL;

ALTER TABLE staff_users ALTER COLUMN discord_id SET NOT NULL;
ALTER TABLE staff_users ALTER COLUMN discord_username SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS staff_users_discord_id_key
  ON staff_users(discord_id);

DROP TABLE IF EXISTS email_verification_tokens;
DROP TABLE IF EXISTS password_reset_tokens;

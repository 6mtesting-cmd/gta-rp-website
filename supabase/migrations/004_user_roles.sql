-- Run this on databases that applied 001 before discord_roles was added.
-- Fresh installs already include the column.
--
-- staff_users is now the account table for every Discord user who signs in.
-- discord_roles holds the guild role IDs captured at the last sign-in;
-- reviewer access is computed from these plus DISCORD_REVIEWER_ROLE_IDS.

ALTER TABLE staff_users
  ADD COLUMN IF NOT EXISTS discord_roles JSONB NOT NULL DEFAULT '[]'::jsonb;

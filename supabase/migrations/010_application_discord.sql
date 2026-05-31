-- Bot-driven applications flow: a per-type Discord channel the bot posts to, and
-- the posted message coordinates stored on each submission so either the website
-- or the bot can edit it (purple pending -> green accepted / red denied).
-- Run AFTER 001..009.

ALTER TABLE application_types
  ADD COLUMN IF NOT EXISTS discord_channel_id TEXT;

ALTER TABLE application_submissions
  ADD COLUMN IF NOT EXISTS discord_channel_id TEXT,
  ADD COLUMN IF NOT EXISTS discord_message_id TEXT;

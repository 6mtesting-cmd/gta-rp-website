-- User-selected profile cosmetics (frames + banner/card themes).

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS profile_frame_id TEXT,
  ADD COLUMN IF NOT EXISTS profile_theme_id TEXT;

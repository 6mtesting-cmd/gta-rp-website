-- Discord profile banner URL synced at login / role refresh (like `image` for
-- avatars). User uploads stay in `cover_image` and take priority when set.

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS banner_image TEXT;

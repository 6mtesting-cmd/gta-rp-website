-- Per-user profile visibility preferences (all default to public).

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS profile_privacy JSONB NOT NULL DEFAULT '{
    "showBio": true,
    "showFollowers": true,
    "showFollowing": true,
    "showActivity": true,
    "showOnlineStatus": true
  }'::jsonb;

-- Staff-granted profile accolades (Community Director+ can add/remove via the site).

CREATE TABLE IF NOT EXISTS profile_accolades (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  granted_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, label)
);

CREATE INDEX IF NOT EXISTS idx_profile_accolades_user ON profile_accolades(user_id);

ALTER TABLE profile_accolades ENABLE ROW LEVEL SECURITY;

-- Court & public records system (local dev first).
-- Run AFTER 001..011. RLS enabled; app uses service-role key.

CREATE TABLE IF NOT EXISTS court_cases (
  id BIGSERIAL PRIMARY KEY,
  case_number TEXT NOT NULL UNIQUE,
  character_name TEXT NOT NULL,
  discord_id TEXT,
  arrested_at TIMESTAMPTZ NOT NULL,
  arresting_officer TEXT,
  agency TEXT,
  location TEXT,
  narrative TEXT,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'sealed', 'expunged', 'appeal_pending', 'appeal_granted')),
  visibility TEXT NOT NULL DEFAULT 'public'
    CHECK (visibility IN ('public', 'sealed')),
  created_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_court_cases_character_name
  ON court_cases (character_name);
CREATE INDEX IF NOT EXISTS idx_court_cases_discord_id
  ON court_cases (discord_id);
CREATE INDEX IF NOT EXISTS idx_court_cases_status
  ON court_cases (status);
CREATE INDEX IF NOT EXISTS idx_court_cases_arrested_at
  ON court_cases (arrested_at DESC);

ALTER TABLE court_cases ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS court_charges (
  id BIGSERIAL PRIMARY KEY,
  case_id BIGINT NOT NULL REFERENCES court_cases(id) ON DELETE CASCADE,
  charge_name TEXT NOT NULL,
  charge_code TEXT,
  severity TEXT NOT NULL DEFAULT 'misdemeanor'
    CHECK (severity IN ('infraction', 'misdemeanor', 'felony')),
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'expunged')),
  expunged_at TIMESTAMPTZ,
  expunged_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_court_charges_case_id
  ON court_charges (case_id);

ALTER TABLE court_charges ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS court_appeals (
  id BIGSERIAL PRIMARY KEY,
  case_id BIGINT NOT NULL REFERENCES court_cases(id) ON DELETE CASCADE,
  filed_by BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'granted', 'denied')),
  reviewed_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  reviewer_notes TEXT,
  filed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_court_appeals_case_id
  ON court_appeals (case_id);
CREATE INDEX IF NOT EXISTS idx_court_appeals_status
  ON court_appeals (status);

-- One open appeal per case at a time.
CREATE UNIQUE INDEX IF NOT EXISTS court_appeals_one_pending_per_case
  ON court_appeals (case_id)
  WHERE status = 'pending';

ALTER TABLE court_appeals ENABLE ROW LEVEL SECURITY;

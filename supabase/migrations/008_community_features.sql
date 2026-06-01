-- Consolidated migration for the community feature set ported from the forum
-- app (genericized — no LEO/FTO/DOJ/rank concepts). Run AFTER 001..007.
-- All tables are RLS-locked; the app reads/writes via the service-role key.

-- ============================================================
-- Notifications
-- ============================================================
CREATE TABLE IF NOT EXISTS notifications (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,                 -- "follow" | "application" | "system" | ...
  message TEXT NOT NULL,
  link TEXT,
  read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notifications_user
  ON notifications(user_id, read, created_at DESC);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- Applications engine (generic, scalable)
-- ============================================================

-- An application "type" is an admin-defined form: JSON questions + a JSON
-- review-stage workflow. `slug` is the routing/foreign key.
CREATE TABLE IF NOT EXISTS application_types (
  id BIGSERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT,
  description TEXT,
  requirements TEXT,
  questions JSONB NOT NULL DEFAULT '[]'::jsonb,      -- [{id,text,type,required,order,hint,options,minLength,maxLength}]
  required_role TEXT,                                 -- StaffRole key, or null = anyone
  review_stages JSONB NOT NULL DEFAULT '[]'::jsonb,   -- [{stage,role,action}]
  is_open BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_application_types_open ON application_types(is_open);

CREATE TABLE IF NOT EXISTS application_submissions (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  application_type TEXT NOT NULL REFERENCES application_types(slug) ON DELETE CASCADE,
  responses JSONB NOT NULL DEFAULT '{}'::jsonb,       -- {questionId: response}
  status TEXT NOT NULL DEFAULT 'pending',             -- pending|under_review|accepted|denied (applicant-visible)
  review_status TEXT NOT NULL DEFAULT 'awaiting_review',
  current_stage INT NOT NULL DEFAULT 1,
  denial_count INT NOT NULL DEFAULT 0,
  last_denied_at TIMESTAMPTZ,
  cooldown_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_app_sub_user ON application_submissions(user_id);
CREATE INDEX IF NOT EXISTS idx_app_sub_type ON application_submissions(application_type);
CREATE INDEX IF NOT EXISTS idx_app_sub_status ON application_submissions(status);

CREATE TABLE IF NOT EXISTS application_drafts (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  application_type TEXT NOT NULL REFERENCES application_types(slug) ON DELETE CASCADE,
  responses JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, application_type)
);

CREATE TABLE IF NOT EXISTS application_notes (
  id BIGSERIAL PRIMARY KEY,
  submission_id BIGINT NOT NULL REFERENCES application_submissions(id) ON DELETE CASCADE,
  author_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_app_notes_sub ON application_notes(submission_id);

CREATE TABLE IF NOT EXISTS application_review_history (
  id BIGSERIAL PRIMARY KEY,
  submission_id BIGINT NOT NULL REFERENCES application_submissions(id) ON DELETE CASCADE,
  reviewer_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  stage INT NOT NULL,
  action TEXT NOT NULL,                 -- requirements_met|requirements_not_met|accepted|denied
  review_status TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_app_hist_sub ON application_review_history(submission_id);

ALTER TABLE application_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE application_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE application_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE application_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE application_review_history ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- Admin tooling: error logs + dynamic role permissions
-- ============================================================
CREATE TABLE IF NOT EXISTS error_logs (
  id BIGSERIAL PRIMARY KEY,
  code TEXT NOT NULL,                  -- e.g. AUTH_001
  category TEXT NOT NULL,              -- AUTH | DISCORD | DATABASE | PERMISSION | SYSTEM
  severity TEXT NOT NULL,              -- low | medium | high | critical
  user_message TEXT NOT NULL,
  admin_message TEXT NOT NULL,
  details TEXT,
  user_id BIGINT,
  discord_id TEXT,
  ip_address TEXT,
  user_agent TEXT,
  path TEXT,
  resolved BOOLEAN NOT NULL DEFAULT FALSE,
  resolved_at TIMESTAMPTZ,
  resolved_by BIGINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_error_logs_created ON error_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_error_logs_category ON error_logs(category);
CREATE INDEX IF NOT EXISTS idx_error_logs_severity ON error_logs(severity);
CREATE INDEX IF NOT EXISTS idx_error_logs_resolved ON error_logs(resolved);

-- Dynamic permission grants layered on top of the static role tiers in roles.ts.
CREATE TABLE IF NOT EXISTS role_permissions (
  id BIGSERIAL PRIMARY KEY,
  role TEXT NOT NULL,                  -- StaffRole key (member..founder)
  permission TEXT NOT NULL,            -- scope string, e.g. "applications.review"
  granted BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (role, permission)
);
CREATE INDEX IF NOT EXISTS idx_role_permissions_role ON role_permissions(role);

ALTER TABLE error_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- Retire the legacy single-application table. It is fully superseded by the
-- applications engine above (application_types / application_submissions), and
-- no code references it anymore. Omit this line if you still need its old data.
-- ============================================================
DROP TABLE IF EXISTS applications;

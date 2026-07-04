-- Admin-managed community events (shown on /events and the homepage).

CREATE TABLE IF NOT EXISTS community_events (
  id BIGSERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  date DATE NOT NULL,
  time TEXT,
  description TEXT NOT NULL,
  location TEXT,
  href TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_community_events_date
  ON community_events (date DESC, id DESC);

ALTER TABLE community_events ENABLE ROW LEVEL SECURITY;

INSERT INTO community_events (slug, title, date, time, description, location, href)
VALUES
  (
    'community-town-hall',
    'Community town hall',
    '2026-07-12',
    '7:00 PM ET',
    'Meet the leadership team, ask questions about launch plans, and hear what''s coming next for Leonida State.',
    'Discord voice stage',
    'https://discord.gg/aXPGadWAe4'
  ),
  (
    'police-department-intro',
    'Police department intro session',
    '2026-07-19',
    '8:00 PM ET',
    'Learn how the department is structured, what training looks like, and how to get involved in law enforcement RP.',
    'Discord',
    NULL
  ),
  (
    'rules-and-expectations-qna',
    'Rules & expectations Q&A',
    '2026-06-28',
    '6:30 PM ET',
    'A walkthrough of our official roleplay rules with time for questions from new and returning members.',
    'Discord',
    NULL
  )
ON CONFLICT (slug) DO NOTHING;

-- Public real estate and business listings.

CREATE TABLE IF NOT EXISTS listings (
  id BIGSERIAL PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('real_estate', 'business')),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  location TEXT,
  summary TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price TEXT,
  status TEXT NOT NULL DEFAULT 'available'
    CHECK (status IN ('available', 'unavailable')),
  image_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_listings_kind_status
  ON listings (kind, status, sort_order ASC, name ASC);

ALTER TABLE listings ENABLE ROW LEVEL SECURITY;

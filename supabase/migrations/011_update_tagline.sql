UPDATE site_settings
SET
  value = 'Serious roleplay. Real stories.',
  updated_at = NOW()
WHERE key = 'tagline'
  AND value ILIKE '%semi-serious%';

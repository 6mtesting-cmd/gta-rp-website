UPDATE site_settings
SET
  value = 'Serious Roleplay. Real stories.',
  updated_at = NOW()
WHERE key = 'tagline'
  AND (
    value ILIKE '%semi-serious%'
    OR value ILIKE '%serious roleplay%'
  );

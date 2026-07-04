-- Rename stored Co-Founder accolade label to Co Founder.

UPDATE profile_accolades
SET label = 'Co Founder'
WHERE label = 'Co-Founder';

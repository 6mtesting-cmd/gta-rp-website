ALTER TABLE roster_members
  ADD COLUMN IF NOT EXISTS auto_synced BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE roster_members
SET auto_synced = TRUE
WHERE added_by IS NULL
  AND hidden = FALSE;

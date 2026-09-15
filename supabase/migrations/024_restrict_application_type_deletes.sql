-- Preserve application history when an application type is removed.
-- Admins can close a type to stop new submissions; deleting the type should
-- not cascade-delete submitted applications, review notes, or draft work.

ALTER TABLE application_submissions
  DROP CONSTRAINT IF EXISTS application_submissions_application_type_fkey,
  ADD CONSTRAINT application_submissions_application_type_fkey
    FOREIGN KEY (application_type)
    REFERENCES application_types(slug)
    ON DELETE RESTRICT;

ALTER TABLE application_drafts
  DROP CONSTRAINT IF EXISTS application_drafts_application_type_fkey,
  ADD CONSTRAINT application_drafts_application_type_fkey
    FOREIGN KEY (application_type)
    REFERENCES application_types(slug)
    ON DELETE RESTRICT;

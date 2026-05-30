-- Run this on databases that already applied 001 BEFORE row-level security was
-- added to it. Fresh installs using the updated 001_initial_schema.sql already
-- enable RLS and do not need this file.
--
-- Why: Supabase exposes every table in the `public` schema through a public
-- REST API, and the `anon` API key is meant to ship to browsers. Without RLS,
-- anyone with the project URL + anon key could read every application
-- (Discord IDs, ages, written answers) and forge or delete rows. The app only
-- uses the service-role key, which bypasses RLS, so enabling RLS with no
-- policies is a deny-all for the public roles and costs the app nothing.

ALTER TABLE applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_users ENABLE ROW LEVEL SECURITY;

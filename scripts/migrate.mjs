// Apply Supabase migrations via psql, using SUPABASE_DB_URL from .env.local.
//
// Usage:
//   npm run db:migrate -- 008_community_features.sql        (apply one file)
//   npm run db:migrate -- 007_users_restructure.sql 008_community_features.sql
//
// It applies ONLY the file(s) you name — it does NOT re-run the whole numbered
// sequence, because later migrations rename/drop objects earlier ones created
// (e.g. staff_users -> users), so blindly re-running 001.. would fail. Apply
// each new migration once, in order. (psql 17 must be on PATH.)

import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

const MIGRATIONS_DIR = join(process.cwd(), "supabase", "migrations");

function loadDbUrl() {
  if (process.env.SUPABASE_DB_URL) return process.env.SUPABASE_DB_URL;
  const envPath = join(process.cwd(), ".env.local");
  if (existsSync(envPath)) {
    for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
      const match = line.match(/^\s*SUPABASE_DB_URL\s*=\s*(.+?)\s*$/);
      if (match) return match[1].replace(/^["']|["']$/g, "");
    }
  }
  return null;
}

const url = loadDbUrl();
if (!url) {
  console.error(
    "Missing SUPABASE_DB_URL. Add it to .env.local (Supabase > Settings > " +
      "Database > Connection string > Session pooler URI, with the password).",
  );
  process.exit(1);
}

const args = process.argv.slice(2);
if (args.length === 0) {
  const available = readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith(".sql"))
    .sort();
  console.error("Name the migration file(s) to apply. Available:\n");
  for (const f of available) console.error(`  ${f}`);
  console.error("\ne.g.  npm run db:migrate -- 008_community_features.sql");
  process.exit(1);
}

for (const arg of args) {
  const file = arg.endsWith(".sql") ? arg : `${arg}.sql`;
  const path = join(MIGRATIONS_DIR, file);
  if (!existsSync(path)) {
    console.error(`Migration not found: ${file}`);
    process.exit(1);
  }
  console.log(`\n=== applying ${file} ===`);
  execFileSync("psql", [url, "-v", "ON_ERROR_STOP=1", "-f", path], {
    stdio: "inherit",
  });
}

console.log("\n✓ Done.");

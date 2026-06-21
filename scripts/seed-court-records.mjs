// Seed sample court records for local testing.
// Requires SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in .env.local
//
// Usage: node scripts/seed-court-records.mjs

import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnv() {
  const envPath = join(process.cwd(), ".env.local");
  const result = {};
  if (!existsSync(envPath)) return result;
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.+?)\s*$/);
    if (match) result[match[1]] = match[2].replace(/^["']|["']$/g, "");
  }
  return result;
}

const env = { ...loadEnv(), ...process.env };
const url = env.SUPABASE_URL;
const key = env.SUPABASE_SERVICE_ROLE_KEY ?? env.SUPABASE_SECRET_KEY;

if (!url || !key) {
  console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const now = Date.now();
const daysAgo = (n) => new Date(now - n * 24 * 60 * 60 * 1000).toISOString();

const samples = [
  {
    case_number: "CR-2026-00001",
    character_name: "John Mackintosh",
    discord_id: null,
    arrested_at: daysAgo(45),
    arresting_officer: "Officer Smith",
    agency: "LSPD",
    location: "Legion Square",
    narrative: "Traffic stop escalated to arrest.",
    status: "active",
    visibility: "public",
    charges: [
      { charge_name: "Evading arrest", charge_code: "PC-148", severity: "misdemeanor" },
    ],
  },
  {
    case_number: "CR-2026-00002",
    character_name: "Jane Doe",
    discord_id: null,
    arrested_at: daysAgo(5),
    arresting_officer: "Deputy Jones",
    agency: "BCSO",
    location: "Sandy Shores",
    narrative: "Recent arrest — not yet appeal eligible.",
    status: "active",
    visibility: "public",
    charges: [
      { charge_name: "Possession", charge_code: "HS-11350", severity: "felony" },
    ],
  },
  {
    case_number: "CR-2026-00003",
    character_name: "Sealed Citizen",
    discord_id: null,
    arrested_at: daysAgo(60),
    arresting_officer: "Detective Lee",
    agency: "LSPD",
    location: "Vinewood",
    narrative: "Case sealed from public view.",
    status: "sealed",
    visibility: "sealed",
    charges: [
      { charge_name: "Burglary", charge_code: "PC-459", severity: "felony" },
    ],
  },
];

for (const sample of samples) {
  const { charges, ...caseRow } = sample;
  const { data: existing } = await supabase
    .from("court_cases")
    .select("id")
    .eq("case_number", caseRow.case_number)
    .maybeSingle();

  if (existing) {
    console.log(`Skip ${caseRow.case_number} (already exists)`);
    continue;
  }

  const { data: inserted, error } = await supabase
    .from("court_cases")
    .insert(caseRow)
    .select("id")
    .single();

  if (error) {
    console.error(`Failed ${caseRow.case_number}:`, error.message);
    continue;
  }

  const chargeRows = charges.map((charge) => ({
    case_id: inserted.id,
    charge_name: charge.charge_name,
    charge_code: charge.charge_code,
    severity: charge.severity,
  }));

  const { error: chargeError } = await supabase.from("court_charges").insert(chargeRows);
  if (chargeError) {
    console.error(`Charges failed for ${caseRow.case_number}:`, chargeError.message);
  } else {
    console.log(`Seeded ${caseRow.case_number}`);
  }
}

console.log("Done.");

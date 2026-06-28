// Record one bundled community update per production deploy.
// Runs after `next build` — failures are logged but do not fail the build.
//
// Requires: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, git history during build.
// Skips: preview/dev builds, redeploys of the same commit, chore-only deploys.

import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";

const LAST_SHA_KEY = "deploy_updates_last_sha";
const MAX_DEPLOY_UPDATES = 30;
const SKIP_SUBJECT = /\[skip-update\]/i;

const SKIP_PATTERNS = [
  /^merge /i,
  /^Merge pull request/i,
  /^Merge branch/i,
  /^Revert "/i,
  /^chore(\(|:)/i,
  /^ci(\(|:)/i,
  /^deps(\(|:)/i,
  /^bump /i,
  /^lint(\(|:)/i,
  /^format(\(|:)/i,
  /^style(\(|:)/i,
  /^test(\(|:)/i,
  /^docs(\(|:)/i,
];

function loadEnv() {
  const envPath = join(process.cwd(), ".env.local");
  const result = { ...process.env };
  if (!existsSync(envPath)) return result;
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.+?)\s*$/);
    if (match) result[match[1]] = match[2].replace(/^["']|["']$/g, "");
  }
  return result;
}

function git(args) {
  return execFileSync("git", args, { encoding: "utf8" }).trim();
}

function shouldSkipSubject(subject) {
  const trimmed = subject.trim();
  if (!trimmed || SKIP_SUBJECT.test(trimmed)) return true;
  return SKIP_PATTERNS.some((pattern) => pattern.test(trimmed));
}

function formatSubject(subject) {
  const trimmed = subject.trim();
  const conventional = trimmed.match(
    /^(feat|fix|perf|refactor|build)(\([^)]+\))?!?:\s*(.+)$/i,
  );
  if (conventional) {
    const verbs = {
      feat: "Added",
      fix: "Fixed",
      perf: "Improved",
      refactor: "Updated",
      build: "Updated",
    };
    const verb = verbs[conventional[1].toLowerCase()] ?? "Updated";
    const detail = conventional[3].trim().replace(/\.$/, "");
    const lowerDetail = detail.toLowerCase();

    if (
      verb === "Added" &&
      /^(add|enhance|implement|introduce|integrate|update|improve)/i.test(lowerDetail)
    ) {
      return detail.charAt(0).toUpperCase() + detail.slice(1);
    }

    return `${verb} ${detail.charAt(0).toLowerCase()}${detail.slice(1)}`;
  }

  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).replace(/\.$/, "");
}

function collectSubjects(lastSha, currentSha) {
  let raw = [];

  if (lastSha) {
    try {
      raw = git([
        "log",
        `${lastSha}..${currentSha}`,
        "--pretty=format:%s",
        "--no-merges",
      ])
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
    } catch {
      console.warn("[deploy-update] Could not read commit range; skipping update.");
      return [];
    }
  } else {
    raw = git(["log", "-15", "--pretty=format:%s", "--no-merges"])
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
  }

  const formatted = [];
  const seen = new Set();

  for (const subject of raw) {
    if (shouldSkipSubject(subject)) continue;
    const line = formatSubject(subject);
    const key = line.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    formatted.push(line);
  }

  return formatted;
}

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

function buildUpdatePayload(subjects, currentSha) {
  const count = subjects.length;
  const summary =
    count === 1
      ? "One improvement in this release."
      : `${count} improvements in this release.`;

  const shortSha = currentSha.slice(0, 7);
  const date = todayIsoDate();

  return {
    slug: `deploy-${date}-${shortSha}`,
    title: "Site improvements",
    date,
    summary,
    body: subjects,
    deploy_sha: currentSha,
    source: "deploy",
  };
}

async function pruneOldDeployUpdates(supabase) {
  const { data, error } = await supabase
    .from("site_updates")
    .select("id")
    .eq("source", "deploy")
    .order("created_at", { ascending: false });

  if (error) throw error;

  const stale = (data ?? []).slice(MAX_DEPLOY_UPDATES);
  if (stale.length === 0) return;

  const ids = stale.map((row) => row.id);
  const { error: deleteError } = await supabase
    .from("site_updates")
    .delete()
    .in("id", ids);

  if (deleteError) throw deleteError;
}

async function main() {
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") {
    console.log("[deploy-update] Skipped (not a production deploy).");
    return;
  }

  const env = loadEnv();
  const url = env.SUPABASE_URL;
  const key = env.SUPABASE_SERVICE_ROLE_KEY ?? env.SUPABASE_SECRET_KEY;

  if (!url || !key) {
    console.log("[deploy-update] Skipped (Supabase not configured).");
    return;
  }

  let currentSha;
  try {
    currentSha = process.env.VERCEL_GIT_COMMIT_SHA ?? git(["rev-parse", "HEAD"]);
  } catch {
    console.log("[deploy-update] Skipped (git unavailable).");
    return;
  }

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: existingForSha } = await supabase
    .from("site_updates")
    .select("id")
    .eq("deploy_sha", currentSha)
    .maybeSingle();

  if (existingForSha) {
    console.log(`[deploy-update] Skipped (update already recorded for ${currentSha.slice(0, 7)}).`);
    return;
  }

  const { data: lastShaRow } = await supabase
    .from("site_settings")
    .select("value")
    .eq("key", LAST_SHA_KEY)
    .maybeSingle();

  const lastSha = lastShaRow?.value?.trim() || null;

  if (lastSha === currentSha) {
    console.log("[deploy-update] Skipped (same commit as last deploy).");
    return;
  }

  const subjects = collectSubjects(lastSha, currentSha);
  if (subjects.length === 0) {
    await supabase.from("site_settings").upsert(
      {
        key: LAST_SHA_KEY,
        value: currentSha,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" },
    );
    console.log("[deploy-update] Skipped (no user-facing commits in this deploy).");
    return;
  }

  const payload = buildUpdatePayload(subjects, currentSha);

  const { error: insertError } = await supabase.from("site_updates").insert(payload);
  if (insertError) throw insertError;

  const { error: settingError } = await supabase.from("site_settings").upsert(
    {
      key: LAST_SHA_KEY,
      value: currentSha,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" },
  );
  if (settingError) throw settingError;

  await pruneOldDeployUpdates(supabase);

  console.log(
    `[deploy-update] Recorded "${payload.title}" with ${subjects.length} change${subjects.length === 1 ? "" : "s"}.`,
  );
}

main().catch((error) => {
  console.warn("[deploy-update] Failed:", error instanceof Error ? error.message : error);
});

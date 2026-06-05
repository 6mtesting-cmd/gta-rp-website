import { getSupabase } from "./supabase";

// ===========================================================================
// DB-backed site settings — a generic key/value store (site_settings table:
// key TEXT PK, value TEXT, updated_at TIMESTAMPTZ). The low-level helpers read
// and write raw string values; the typed facade below coerces them into a
// strongly-typed SiteSettings object with sensible defaults.
//
// The root layout reads settings on every request, so getSiteSettings() is
// backed by a short-lived in-memory cache (mirrors the grant cache in
// permissions.ts). updateSiteSettings() invalidates it.
// ===========================================================================

// ---------------------------------------------------------------------------
// Low-level key/value access
// ---------------------------------------------------------------------------

type SettingRow = { key: string; value: string | null };

export async function getSetting(key: string): Promise<string | null> {
  const { data, error } = await getSupabase()
    .from("site_settings")
    .select("value")
    .eq("key", key)
    .maybeSingle();

  if (error) throw error;
  return (data as { value: string | null } | null)?.value ?? null;
}

// Upsert on the primary key so writes are idempotent.
export async function setSetting(key: string, value: string): Promise<void> {
  const { error } = await getSupabase()
    .from("site_settings")
    .upsert(
      { key, value, updated_at: new Date().toISOString() },
      { onConflict: "key" },
    );

  if (error) throw error;
}

export async function getAllSettings(): Promise<Record<string, string>> {
  const { data, error } = await getSupabase()
    .from("site_settings")
    .select("key, value");

  if (error) throw error;

  const result: Record<string, string> = {};
  for (const row of (data ?? []) as SettingRow[]) {
    if (row.value !== null) result[row.key] = row.value;
  }
  return result;
}

// ---------------------------------------------------------------------------
// Typed facade
// ---------------------------------------------------------------------------

export type SiteSettings = {
  maintenanceMode: boolean;
  siteName: string;
  tagline: string;
  discordInvite: string;
  // A couple of generic, optional fields commonly toggled on a community site.
  registrationOpen: boolean;
  announcement: string;
};

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  maintenanceMode: false,
  siteName: "GTA 6 RP",
  tagline: "Serious Roleplay. Real stories.",
  discordInvite: "https://discord.gg/aXPGadWAe4",
  registrationOpen: true,
  announcement: "",
};

// DB keys for each setting (kept stable & explicit).
const KEYS = {
  maintenanceMode: "maintenance_mode",
  siteName: "site_name",
  tagline: "tagline",
  discordInvite: "discord_invite",
  registrationOpen: "registration_open",
  announcement: "announcement",
} as const;

function coerceBool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined) return fallback;
  return value === "true" || value === "1";
}

function coerceString(value: string | undefined, fallback: string): string {
  return value !== undefined ? value : fallback;
}

// ---------------------------------------------------------------------------
// Cache (short TTL so admin edits propagate quickly; layout reads every request)
// ---------------------------------------------------------------------------
type SettingsCache = { settings: SiteSettings; expiresAt: number };
let settingsCache: SettingsCache | null = null;
const CACHE_TTL_MS = 10_000;

export function invalidateSettingsCache(): void {
  settingsCache = null;
}

export async function getSiteSettings(): Promise<SiteSettings> {
  const now = Date.now();
  if (settingsCache && settingsCache.expiresAt > now) {
    return settingsCache.settings;
  }

  // Settings must never break rendering: the root layout reads them on every
  // request (including static prerenders at build time, where Supabase env is
  // absent). Any failure falls back to defaults.
  let raw: Record<string, string>;
  try {
    raw = await getAllSettings();
  } catch {
    settingsCache = { settings: DEFAULT_SITE_SETTINGS, expiresAt: now + CACHE_TTL_MS };
    return DEFAULT_SITE_SETTINGS;
  }

  const settings: SiteSettings = {
    maintenanceMode: coerceBool(
      raw[KEYS.maintenanceMode],
      DEFAULT_SITE_SETTINGS.maintenanceMode,
    ),
    siteName: coerceString(raw[KEYS.siteName], DEFAULT_SITE_SETTINGS.siteName),
    tagline: coerceString(raw[KEYS.tagline], DEFAULT_SITE_SETTINGS.tagline),
    discordInvite: coerceString(
      raw[KEYS.discordInvite],
      DEFAULT_SITE_SETTINGS.discordInvite,
    ),
    registrationOpen: coerceBool(
      raw[KEYS.registrationOpen],
      DEFAULT_SITE_SETTINGS.registrationOpen,
    ),
    announcement: coerceString(
      raw[KEYS.announcement],
      DEFAULT_SITE_SETTINGS.announcement,
    ),
  };

  // #region agent log
  fetch("http://127.0.0.1:7906/ingest/a78aa666-a0fd-4d85-bec6-073d6c357a0c", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Debug-Session-Id": "b94101",
    },
    body: JSON.stringify({
      sessionId: "b94101",
      location: "settings-store.ts:getSiteSettings",
      message: "tagline resolved",
      data: {
        dbTaglineRaw: raw[KEYS.tagline] ?? null,
        resolvedTagline: settings.tagline,
      },
      timestamp: Date.now(),
      hypothesisId: "H2",
      runId: "post-fix",
    }),
  }).catch(() => {});
  // #endregion

  settingsCache = { settings, expiresAt: now + CACHE_TTL_MS };
  return settings;
}

// Persist a partial update. Only the provided keys are written; the cache is
// invalidated so the next read reflects the change immediately.
export async function updateSiteSettings(
  partial: Partial<SiteSettings>,
): Promise<void> {
  const writes: Promise<void>[] = [];

  if (partial.maintenanceMode !== undefined) {
    writes.push(
      setSetting(KEYS.maintenanceMode, partial.maintenanceMode ? "true" : "false"),
    );
  }
  if (partial.siteName !== undefined) {
    writes.push(setSetting(KEYS.siteName, partial.siteName));
  }
  if (partial.tagline !== undefined) {
    writes.push(setSetting(KEYS.tagline, partial.tagline));
  }
  if (partial.discordInvite !== undefined) {
    writes.push(setSetting(KEYS.discordInvite, partial.discordInvite));
  }
  if (partial.registrationOpen !== undefined) {
    writes.push(
      setSetting(
        KEYS.registrationOpen,
        partial.registrationOpen ? "true" : "false",
      ),
    );
  }
  if (partial.announcement !== undefined) {
    writes.push(setSetting(KEYS.announcement, partial.announcement));
  }

  await Promise.all(writes);
  invalidateSettingsCache();
}

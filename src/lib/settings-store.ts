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
  featuredMemberIds: string;
};

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  maintenanceMode: false,
  siteName: "Leonida State",
  tagline: "Serious Roleplay. Real stories.",
  discordInvite: "https://discord.gg/aXPGadWAe4",
  registrationOpen: true,
  announcement: "",
  featuredMemberIds: "",
};

// DB keys for each setting (kept stable & explicit).
const KEYS = {
  maintenanceMode: "maintenance_mode",
  siteName: "site_name",
  tagline: "tagline",
  discordInvite: "discord_invite",
  registrationOpen: "registration_open",
  announcement: "announcement",
  featuredMemberIds: "featured_member_ids",
} as const;

function coerceBool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined) return fallback;
  return value === "true" || value === "1";
}

function coerceString(value: string | undefined, fallback: string): string {
  return value !== undefined ? value : fallback;
}

const DISCORD_INVITE_CODE_PATTERN = /^[A-Za-z0-9_-]{2,64}$/;
const DISCORD_INVITE_HOSTS = new Set([
  "discord.gg",
  "discord.com",
  "discordapp.com",
]);

function withoutWww(hostname: string): string {
  return hostname.toLowerCase().replace(/^www\./, "");
}

function pathSegments(url: URL): string[] {
  return url.pathname.split("/").filter(Boolean);
}

export function normalizeDiscordInviteUrl(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  if (DISCORD_INVITE_CODE_PATTERN.test(trimmed)) {
    return `https://discord.gg/${trimmed}`;
  }

  const candidate = trimmed.includes("://") ? trimmed : `https://${trimmed}`;

  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return null;
  }

  if (url.protocol !== "https:") return null;

  const host = withoutWww(url.hostname);
  if (!DISCORD_INVITE_HOSTS.has(host)) return null;

  const segments = pathSegments(url);
  const code =
    host === "discord.gg"
      ? segments[0]
      : segments[0]?.toLowerCase() === "invite"
        ? segments[1]
        : null;

  if (!code || !DISCORD_INVITE_CODE_PATTERN.test(code)) return null;

  return host === "discord.gg"
    ? `https://discord.gg/${code}`
    : `https://discord.com/invite/${code}`;
}

const LEGACY_SITE_NAMES = new Set(["6M", "GTA 6 RP"]);

function normalizeSiteName(name: string): string {
  return LEGACY_SITE_NAMES.has(name.trim()) ? DEFAULT_SITE_SETTINGS.siteName : name;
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
    siteName: normalizeSiteName(
      coerceString(raw[KEYS.siteName], DEFAULT_SITE_SETTINGS.siteName),
    ),
    tagline: coerceString(raw[KEYS.tagline], DEFAULT_SITE_SETTINGS.tagline),
    discordInvite:
      normalizeDiscordInviteUrl(
        coerceString(raw[KEYS.discordInvite], DEFAULT_SITE_SETTINGS.discordInvite),
      ) ?? DEFAULT_SITE_SETTINGS.discordInvite,
    registrationOpen: coerceBool(
      raw[KEYS.registrationOpen],
      DEFAULT_SITE_SETTINGS.registrationOpen,
    ),
    announcement: coerceString(
      raw[KEYS.announcement],
      DEFAULT_SITE_SETTINGS.announcement,
    ),
    featuredMemberIds: coerceString(
      raw[KEYS.featuredMemberIds],
      DEFAULT_SITE_SETTINGS.featuredMemberIds,
    ),
  };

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
    const discordInvite = normalizeDiscordInviteUrl(partial.discordInvite);
    if (!discordInvite) {
      throw new Error("Discord invite must be a valid Discord HTTPS invite URL.");
    }
    writes.push(setSetting(KEYS.discordInvite, discordInvite));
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
  if (partial.featuredMemberIds !== undefined) {
    writes.push(setSetting(KEYS.featuredMemberIds, partial.featuredMemberIds));
  }

  await Promise.all(writes);
  invalidateSettingsCache();
}

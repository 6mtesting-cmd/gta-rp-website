import { getSupabase, isSupabaseConfigured } from "./supabase";
import {
  isAllowedManualAccoladeLabel,
  isPublicDisplayAccoladeLabel,
  normalizeStoredAccoladeLabel,
} from "./manual-accolades";

const UNIQUE_VIOLATION = "23505";
const UNDEFINED_TABLE = "42P01";
export const ACCOLADE_LABEL_MAX = 40;

export type AddProfileAccoladeResult =
  | { ok: true; accolade: ProfileAccolade }
  | { ok: false; reason: "duplicate" | "unavailable"; message: string };

function isMissingAccoladesTableError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const record = error as { code?: string; message?: string };
  if (record.code === UNDEFINED_TABLE) return true;
  const message = record.message?.toLowerCase() ?? "";
  return (
    message.includes("profile_accolades") &&
    (message.includes("does not exist") || message.includes("could not find"))
  );
}

function accoladesUnavailableMessage(error: unknown): string {
  if (
    error instanceof Error &&
    error.message.includes("Supabase is not configured")
  ) {
    return "Database is not configured in this environment.";
  }
  if (isMissingAccoladesTableError(error)) {
    return "Accolades storage is not set up yet. Run supabase/migrations/013_profile_accolades.sql in Supabase.";
  }
  return "Something went wrong. Please try again.";
}

export type ProfileAccolade = {
  id: number;
  userId: number;
  label: string;
  grantedBy: number | null;
  createdAt: string;
};

type ProfileAccoladeRow = {
  id: number;
  user_id: number;
  label: string;
  granted_by: number | null;
  created_at: string;
};

function rowToAccolade(row: ProfileAccoladeRow): ProfileAccolade {
  return {
    id: row.id,
    userId: row.user_id,
    label: normalizeStoredAccoladeLabel(row.label),
    grantedBy: row.granted_by,
    createdAt: row.created_at,
  };
}

export async function listProfileAccolades(
  userId: number,
): Promise<ProfileAccolade[]> {
  try {
    const { data, error } = await getSupabase()
      .from("profile_accolades")
      .select("id, user_id, label, granted_by, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: true });

    if (error) throw error;
    return ((data ?? []) as ProfileAccoladeRow[]).map(rowToAccolade);
  } catch (error) {
    // Table may not exist yet if migration 013 hasn't been applied.
    console.error("Failed to load profile accolades:", error);
    return [];
  }
}

export async function addProfileAccolade(
  userId: number,
  label: string,
  grantedBy: number,
): Promise<AddProfileAccoladeResult> {
  try {
    const { data, error } = await getSupabase()
      .from("profile_accolades")
      .insert({
        user_id: userId,
        label,
        granted_by: grantedBy,
      })
      .select("id, user_id, label, granted_by, created_at")
      .single();

    if (error) {
      if (error.code === UNIQUE_VIOLATION) {
        return {
          ok: false,
          reason: "duplicate",
          message: "That accolade is already on this profile.",
        };
      }
      return {
        ok: false,
        reason: "unavailable",
        message: accoladesUnavailableMessage(error),
      };
    }

    return { ok: true, accolade: rowToAccolade(data as ProfileAccoladeRow) };
  } catch (error) {
    return {
      ok: false,
      reason: "unavailable",
      message: accoladesUnavailableMessage(error),
    };
  }
}

export async function removeProfileAccolade(
  accoladeId: number,
  userId: number,
): Promise<boolean> {
  const { data, error } = await getSupabase()
    .from("profile_accolades")
    .delete()
    .eq("id", accoladeId)
    .eq("user_id", userId)
    .select("id")
    .maybeSingle();

  if (error) throw error;
  return Boolean(data);
}

export async function getProfileAccolade(
  accoladeId: number,
  userId: number,
): Promise<ProfileAccolade | null> {
  const { data, error } = await getSupabase()
    .from("profile_accolades")
    .select("id, user_id, label, granted_by, created_at")
    .eq("id", accoladeId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;
  return rowToAccolade(data as ProfileAccoladeRow);
}

export async function listPublicAccoladeLabelsByDiscordIds(
  discordIds: string[],
): Promise<Map<string, string[]>> {
  const uniqueIds = [...new Set(discordIds.filter(Boolean))];
  const labelsByDiscordId = new Map<string, string[]>();
  if (uniqueIds.length === 0 || !isSupabaseConfigured()) return labelsByDiscordId;

  try {
    const { data: users, error: usersError } = await getSupabase()
      .from("users")
      .select("id, discord_id")
      .in("discord_id", uniqueIds);

    if (usersError) throw usersError;

    const userIds = ((users ?? []) as { id: number; discord_id: string }[]).map(
      (row) => row.id,
    );
    if (userIds.length === 0) return labelsByDiscordId;

    const discordByUserId = new Map(
      ((users ?? []) as { id: number; discord_id: string }[]).map((row) => [
        row.id,
        row.discord_id,
      ]),
    );

    const { data: accolades, error: accoladesError } = await getSupabase()
      .from("profile_accolades")
      .select("user_id, label")
      .in("user_id", userIds);

    if (accoladesError) throw accoladesError;

    for (const row of (accolades ?? []) as { user_id: number; label: string }[]) {
      const discordId = discordByUserId.get(row.user_id);
      if (!discordId) continue;
      const label = normalizeStoredAccoladeLabel(row.label);
      if (!isPublicDisplayAccoladeLabel(label)) continue;
      const current = labelsByDiscordId.get(discordId) ?? [];
      if (!current.includes(label)) current.push(label);
      labelsByDiscordId.set(discordId, current);
    }

    return labelsByDiscordId;
  } catch (error) {
    console.error("listPublicAccoladeLabelsByDiscordIds failed:", error);
    return labelsByDiscordId;
  }
}

export async function attachPublicAccoladeLabels<T extends { discordId: string }>(
  items: T[],
): Promise<Array<T & { accoladeLabels: string[] }>> {
  const labelsById = await listPublicAccoladeLabelsByDiscordIds(
    items.map((item) => item.discordId),
  );
  return items.map((item) => ({
    ...item,
    accoladeLabels: labelsById.get(item.discordId) ?? [],
  }));
}

export function normalizeAccoladeLabel(value: unknown):
  | { ok: true; label: string }
  | { ok: false; error: string } {
  if (typeof value !== "string") {
    return { ok: false, error: "Accolade label must be text." };
  }

  const label = value.trim().replace(/\s+/g, " ");
  if (!label) {
    return { ok: false, error: "Accolade label is required." };
  }
  if (label.length > ACCOLADE_LABEL_MAX) {
    return {
      ok: false,
      error: `Accolade label must be ${ACCOLADE_LABEL_MAX} characters or fewer.`,
    };
  }

  if (!isAllowedManualAccoladeLabel(label)) {
    return { ok: false, error: "That accolade is not available." };
  }

  return { ok: true, label };
}

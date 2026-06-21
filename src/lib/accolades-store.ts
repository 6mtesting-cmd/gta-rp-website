import { getSupabase } from "./supabase";
import { isAllowedManualAccoladeLabel } from "./manual-accolades";

const UNIQUE_VIOLATION = "23505";
export const ACCOLADE_LABEL_MAX = 40;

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
    label: row.label,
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
): Promise<{ ok: true; accolade: ProfileAccolade } | { ok: false; reason: "duplicate" }> {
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
      return { ok: false, reason: "duplicate" };
    }
    throw error;
  }

  return { ok: true, accolade: rowToAccolade(data as ProfileAccoladeRow) };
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

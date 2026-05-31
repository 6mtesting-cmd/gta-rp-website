import { getSupabase } from "./supabase";
import type {
  EditableProfile,
  ProfileApplicationSummary,
} from "./profile-types";

// Maps the user-editable profile fields onto their snake_case columns. Only
// keys present in the patch are written, so callers can do sparse updates.
export async function updateProfile(
  userId: number,
  patch: EditableProfile,
): Promise<void> {
  const update: Record<string, string | null> = {};

  if ("bio" in patch) update.bio = patch.bio ?? null;
  if ("coverColor" in patch) update.cover_color = patch.coverColor ?? null;
  if ("coverImage" in patch) update.cover_image = patch.coverImage ?? null;
  if ("customImage" in patch) update.custom_image = patch.customImage ?? null;

  if (Object.keys(update).length === 0) return;

  const { error } = await getSupabase()
    .from("users")
    .update(update)
    .eq("id", userId);

  if (error) throw error;
}

type ApplicationSummaryRow = {
  id: number;
  role: string;
  status: string;
  created_at: string;
};

export async function listApplicationsByDiscordId(
  discordId: string,
): Promise<ProfileApplicationSummary[]> {
  const { data, error } = await getSupabase()
    .from("applications")
    .select("id, role, status, created_at")
    .eq("discord_id", discordId)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return ((data ?? []) as ApplicationSummaryRow[]).map((row) => ({
    id: row.id,
    role: row.role,
    status: row.status,
    createdAt: row.created_at,
  }));
}

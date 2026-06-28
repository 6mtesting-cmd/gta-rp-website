import { getSupabase } from "./supabase";
import { describeSupabaseError } from "./supabase-errors";
import type { ProfilePrivacy } from "./profile-privacy";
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
  const update: Record<string, string | null | ProfilePrivacy> = {};

  if ("bio" in patch) update.bio = patch.bio ?? null;
  if ("coverColor" in patch) update.cover_color = patch.coverColor ?? null;
  if ("coverImage" in patch) update.cover_image = patch.coverImage ?? null;
  if ("customImage" in patch) update.custom_image = patch.customImage ?? null;
  if ("profileFrameId" in patch) {
    update.profile_frame_id = patch.profileFrameId ?? null;
  }
  if ("profileThemeId" in patch) {
    update.profile_theme_id = patch.profileThemeId ?? null;
  }
  if ("privacy" in patch && patch.privacy) {
    update.profile_privacy = patch.privacy;
  }

  if (Object.keys(update).length === 0) return;

  update.updated_at = new Date().toISOString();

  const { error } = await getSupabase()
    .from("users")
    .update(update)
    .eq("id", userId);

  if (error) {
    const description = describeSupabaseError(error);
    const wrapped = new Error(description || "Profile update failed.");
    (wrapped as Error & { cause?: unknown }).cause = error;
    throw wrapped;
  }
}

type ApplicationSummaryRow = {
  id: number;
  application_type: string;
  status: string;
  created_at: string;
};

// Submissions from the applications engine, shown on the profile Applications
// tab. `role` carries the application type slug.
export async function listApplicationsByUserId(
  userId: number,
): Promise<ProfileApplicationSummary[]> {
  const { data, error } = await getSupabase()
    .from("application_submissions")
    .select("id, application_type, status, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return ((data ?? []) as ApplicationSummaryRow[]).map((row) => ({
    id: row.id,
    role: row.application_type,
    status: row.status,
    createdAt: row.created_at,
  }));
}

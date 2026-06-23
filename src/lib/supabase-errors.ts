type SupabaseLikeError = {
  message?: string;
  details?: string;
  hint?: string;
  code?: string;
};

export function describeSupabaseError(error: unknown): string {
  if (typeof error === "string") return error;
  if (!error || typeof error !== "object") return "";

  const record = error as SupabaseLikeError;
  return [record.message, record.details, record.hint, record.code]
    .filter((part): part is string => typeof part === "string" && part.length > 0)
    .join(" ");
}

function matchesMissingCosmeticsColumn(record: SupabaseLikeError): boolean {
  if (record.code === "PGRST204") return true;

  const text = [record.message, record.details, record.hint]
    .filter((part): part is string => typeof part === "string" && part.length > 0)
    .join(" ")
    .toLowerCase();

  return (
    text.includes("profile_frame_id") ||
    text.includes("profile_theme_id") ||
    (text.includes("users") &&
      text.includes("column") &&
      text.includes("does not exist"))
  );
}

export function isMissingProfileCosmeticsColumnError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;

  if (matchesMissingCosmeticsColumn(error as SupabaseLikeError)) {
    return true;
  }

  if (error instanceof Error && error.cause && typeof error.cause === "object") {
    return matchesMissingCosmeticsColumn(error.cause as SupabaseLikeError);
  }

  if (error instanceof Error) {
    const text = error.message.toLowerCase();
    return (
      text.includes("profile_frame_id") ||
      text.includes("profile_theme_id") ||
      text.includes("pgrst204")
    );
  }

  return false;
}

export function profileUpdateFailureMessage(error: unknown): string {
  if (isMissingProfileCosmeticsColumnError(error)) {
    return "Profile cosmetics are not set up in the database yet. Run this in the Supabase SQL Editor:\n\nALTER TABLE users ADD COLUMN IF NOT EXISTS profile_frame_id TEXT;\nALTER TABLE users ADD COLUMN IF NOT EXISTS profile_theme_id TEXT;";
  }

  const description = describeSupabaseError(error).trim();
  if (description) {
    console.error("Profile update failed:", description);
  }

  return "Something went wrong. Please try again.";
}

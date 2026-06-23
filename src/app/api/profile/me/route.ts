import { NextResponse } from "next/server";

import { getStaffSession } from "@/lib/admin-auth";
import { loadProfileCosmeticContextForUser } from "@/lib/profile-page-data";
import { validateCosmeticPatch } from "@/lib/profile-cosmetics";
import { validateEditableProfile } from "@/lib/profile-validation";
import { updateProfile } from "@/lib/profile-store";

export async function PATCH(request: Request) {
  let session;
  try {
    session = await getStaffSession(request);
  } catch {
    return NextResponse.json(
      { error: "Sign-in is not configured. Set SESSION_SECRET." },
      { status: 503 },
    );
  }
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const result = validateEditableProfile(body);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  if (
    "profileFrameId" in result.value ||
    "profileThemeId" in result.value
  ) {
    const cosmeticContext = await loadProfileCosmeticContextForUser(
      session.discordId,
      session.userId,
    );
    if (!cosmeticContext) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const cosmeticError = validateCosmeticPatch(result.value, cosmeticContext);
    if (cosmeticError) {
      return NextResponse.json({ error: cosmeticError }, { status: 400 });
    }
  }

  try {
    await updateProfile(session.userId, result.value);
  } catch (error) {
    console.error("Failed to update profile:", error);
    const message =
      error instanceof Error ? error.message.toLowerCase() : "";
    if (
      message.includes("profile_frame_id") ||
      message.includes("profile_theme_id")
    ) {
      return NextResponse.json(
        {
          error:
            "Profile cosmetics are not set up in the database yet. Run migration 018_profile_cosmetics.sql in Supabase.",
        },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }

  return NextResponse.json({ success: true });
}

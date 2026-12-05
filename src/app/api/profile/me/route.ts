import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

import { getStaffSession } from "@/lib/admin-auth";
import { loadProfileCosmeticContextForUser } from "@/lib/profile-page-data";
import { validateCosmeticPatch } from "@/lib/profile-cosmetics";
import { validateEditableProfile } from "@/lib/profile-validation";
import { updateProfile } from "@/lib/profile-store";
import {
  isMissingProfileCosmeticsColumnError,
  profileUpdateFailureMessage,
} from "@/lib/supabase-errors";
import { enforceRateLimit } from "@/lib/rate-limit";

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

  const limited = enforceRateLimit(`profile-edit:${session.userId}`, 20, 60_000);
  if (limited) return limited;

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

  try {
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

    await updateProfile(session.userId, result.value);
    revalidatePath(`/profile/${session.discordId}`);
  } catch (error) {
    console.error("Failed to update profile:", error);
    const status = isMissingProfileCosmeticsColumnError(error) ? 503 : 500;
    return NextResponse.json(
      { error: profileUpdateFailureMessage(error) },
      { status },
    );
  }

  return NextResponse.json({ success: true });
}

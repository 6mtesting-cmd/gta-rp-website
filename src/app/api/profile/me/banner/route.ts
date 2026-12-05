import { NextResponse } from "next/server";

import { getStaffSession } from "@/lib/admin-auth";
import { uploadProfileBanner } from "@/lib/profile-media-upload";
import { updateProfile } from "@/lib/profile-store";
import { getStaffUserById } from "@/lib/staff-users";
import { enforceRateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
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

  const limited = enforceRateLimit(`banner-upload:${session.userId}`, 5, 5 * 60 * 1000);
  if (limited) return limited;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid upload payload." }, { status: 400 });
  }

  const file = formData.get("banner");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Choose an image file to upload." }, { status: 400 });
  }

  const user = await getStaffUserById(session.userId);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const url = await uploadProfileBanner(user.discordId, file);
    await updateProfile(user.id, { coverImage: url });
    return NextResponse.json({ url });
  } catch (error) {
    console.error("POST /api/profile/me/banner failed:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Could not upload banner image.",
      },
      { status: 500 },
    );
  }
}

import { NextResponse } from "next/server";

import {
  enrichMembersWithRoleColors,
  fetchStaffRoleColorMap,
} from "@/lib/discord-role-colors";
import { maybeSyncMembersFromDiscord } from "@/lib/members-sync";
import { listMembers, searchMembers } from "@/lib/staff-users";

// Public, read-only directory search. Returns only safe fields (no email).
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q")?.trim() ?? "";

  try {
    await maybeSyncMembersFromDiscord();

    const [members, roleColorMap] = await Promise.all([
      q ? searchMembers(q) : listMembers(),
      fetchStaffRoleColorMap(),
    ]);
    return NextResponse.json({
      members: enrichMembersWithRoleColors(members, roleColorMap),
    });
  } catch (error) {
    console.error("Failed to search members:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}

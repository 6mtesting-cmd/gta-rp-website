import { NextResponse } from "next/server";

import {
  enrichMembersWithRoleColors,
  fetchStaffRoleColorMap,
} from "@/lib/discord-role-colors";
import {
  enrichMembersWithClassifiedStatus,
  matchesPublicMemberSearch,
} from "@/lib/classified-members";
import { getGuildDirectory } from "@/lib/guild-directory";
import { maybeSyncMembersFromDiscord } from "@/lib/members-sync";
import { listMembers, searchMembers } from "@/lib/staff-users";

// Public, read-only directory search. Returns only safe fields (no email).
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q")?.trim() ?? "";

  try {
    await maybeSyncMembersFromDiscord();

    const [members, roleColorMap, guildDirectory] = await Promise.all([
      q ? searchMembers(q) : listMembers(),
      fetchStaffRoleColorMap(),
      getGuildDirectory(),
    ]);
    const enrichedMembers = enrichMembersWithClassifiedStatus(
      enrichMembersWithRoleColors(members, roleColorMap),
      guildDirectory,
    );
    return NextResponse.json({
      members: q
        ? enrichedMembers.filter((member) => matchesPublicMemberSearch(member, q))
        : enrichedMembers,
    });
  } catch (error) {
    console.error("Failed to search members:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}

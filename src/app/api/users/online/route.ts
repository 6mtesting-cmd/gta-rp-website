import { NextResponse } from "next/server";

import { enrichMembersWithClassifiedStatus } from "@/lib/classified-members";
import { getGuildDirectory } from "@/lib/guild-directory";
import { isOnline } from "@/lib/online";
import { listMembers } from "@/lib/staff-users";

// Public, read-only. Members active within the last 5 minutes.
export async function GET() {
  try {
    const [allMembers, guildDirectory] = await Promise.all([
      listMembers(),
      getGuildDirectory(),
    ]);
    const members = allMembers.filter((member) =>
      isOnline(member.lastActive),
    );
    return NextResponse.json({
      members: enrichMembersWithClassifiedStatus(members, guildDirectory),
    });
  } catch (error) {
    console.error("Failed to load online members:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}

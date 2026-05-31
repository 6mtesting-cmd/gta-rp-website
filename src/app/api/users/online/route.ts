import { NextResponse } from "next/server";

import { isOnline } from "@/lib/online";
import { listMembers } from "@/lib/staff-users";

// Public, read-only. Members active within the last 5 minutes.
export async function GET() {
  try {
    const members = (await listMembers()).filter((member) =>
      isOnline(member.lastActive),
    );
    return NextResponse.json({ members });
  } catch (error) {
    console.error("Failed to load online members:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}

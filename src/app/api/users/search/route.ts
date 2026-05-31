import { NextResponse } from "next/server";

import { listMembers, searchMembers } from "@/lib/staff-users";

// Public, read-only directory search. Returns only safe fields (no email).
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q")?.trim() ?? "";

  try {
    const members = q ? await searchMembers(q) : await listMembers();
    return NextResponse.json({ members });
  } catch (error) {
    console.error("Failed to search members:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}

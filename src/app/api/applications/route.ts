import { NextResponse } from "next/server";

import {
  ensureDefaultApplicationTypes,
  listOpenTypes,
} from "@/lib/application-store";

// Public: the catalogue of currently-open application types. Seeds the default
// "moderator" type on first hit (idempotent), then returns the open list.
export async function GET() {
  try {
    await ensureDefaultApplicationTypes();
    const types = await listOpenTypes();
    return NextResponse.json({ types });
  } catch (error) {
    console.error("Failed to list application types:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}

import { NextResponse } from "next/server";

import { listOpenTypes } from "@/lib/application-store";

// Public: the catalogue of currently-open application types (admin-created).
export async function GET() {
  try {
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

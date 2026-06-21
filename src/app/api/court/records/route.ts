import { NextResponse } from "next/server";

import { courtDevApiGuard } from "@/lib/court-dev-guard";
import { searchPublicRecords } from "@/lib/court-store";

export async function GET(request: Request) {
  const guard = courtDevApiGuard();
  if (guard) return guard;

  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") ?? "";

  try {
    const records = await searchPublicRecords(query);
    return NextResponse.json({ records });
  } catch (error) {
    console.error("GET /api/court/records failed:", error);
    const message =
      error instanceof Error ? error.message : "Failed to search records.";
    return NextResponse.json(
      {
        error:
          process.env.NODE_ENV === "development"
            ? message
            : "Failed to search records.",
      },
      { status: 500 },
    );
  }
}

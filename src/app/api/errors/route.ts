import { NextResponse } from "next/server";

import { getViewerContextFromRequest } from "@/lib/permissions";
import { listErrors, type ErrorLogFilters } from "@/lib/error-store";
import { isErrorCategory, isErrorSeverity } from "@/lib/error-codes";

export async function GET(request: Request) {
  const ctx = await getViewerContextFromRequest(request);
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!ctx.isAdmin) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const filters: ErrorLogFilters = {};

  const category = searchParams.get("category");
  if (category && isErrorCategory(category)) filters.category = category;

  const severity = searchParams.get("severity");
  if (severity && isErrorSeverity(severity)) filters.severity = severity;

  const resolved = searchParams.get("resolved");
  if (resolved === "true") filters.resolved = true;
  else if (resolved === "false") filters.resolved = false;

  try {
    const errors = await listErrors(filters);
    return NextResponse.json({ errors });
  } catch (error) {
    console.error("GET /api/errors failed:", error);
    return NextResponse.json(
      { error: "Failed to load error logs." },
      { status: 500 },
    );
  }
}

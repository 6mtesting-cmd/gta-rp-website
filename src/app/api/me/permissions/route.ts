import { NextResponse } from "next/server";

import {
  getViewerContextFromRequest,
  getPermissionsForRole,
} from "@/lib/permissions";

// The current viewer's effective permission scopes (DB grants + hardcoded
// defaults + webmaster/founder bypass). Anonymous viewers get an empty list.
export async function GET(request: Request) {
  const ctx = await getViewerContextFromRequest(request);
  if (!ctx) {
    return NextResponse.json({ scopes: [] });
  }

  try {
    const resolved = await getPermissionsForRole(ctx.role, ctx.isWebmaster);
    const scopes = Object.entries(resolved)
      .filter(([, granted]) => granted)
      .map(([scope]) => scope);
    return NextResponse.json({ scopes });
  } catch (error) {
    console.error("GET /api/me/permissions failed:", error);
    return NextResponse.json({ scopes: [] });
  }
}

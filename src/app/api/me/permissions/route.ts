import { NextResponse } from "next/server";

import { getViewerContextFromRequest } from "@/lib/permissions";
import { getGrantedScopes } from "@/lib/role-permissions-store";

// The current viewer's granted permission scopes. Anonymous viewers (or those
// without a role) simply get an empty list rather than an error.
export async function GET(request: Request) {
  const ctx = await getViewerContextFromRequest(request);
  if (!ctx || !ctx.role) {
    return NextResponse.json({ scopes: [] });
  }

  try {
    const scopes = await getGrantedScopes(ctx.role);
    return NextResponse.json({ scopes });
  } catch (error) {
    console.error("GET /api/me/permissions failed:", error);
    return NextResponse.json({ scopes: [] });
  }
}

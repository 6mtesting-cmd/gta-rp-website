import { NextResponse } from "next/server";

import {
  getViewerContextFromRequest,
  invalidatePermissionCache,
} from "@/lib/permissions";
import { listAllGrants, setPermission } from "@/lib/role-permissions-store";
import { PERMISSION_SCOPES } from "@/lib/permission-scopes";
import { ROLE_HIERARCHY } from "@/lib/roles";

const ROLE_KEYS = new Set<string>(ROLE_HIERARCHY);
const SCOPE_KEYS = new Set<string>(PERMISSION_SCOPES);

export async function GET(request: Request) {
  const ctx = await getViewerContextFromRequest(request);
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!ctx.scopes.includes("permissions.manage")) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  try {
    const grants = await listAllGrants();
    return NextResponse.json({ grants });
  } catch (error) {
    console.error("GET /api/admin/permissions failed:", error);
    return NextResponse.json(
      { error: "Failed to load permissions." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const ctx = await getViewerContextFromRequest(request);
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!ctx.scopes.includes("permissions.manage")) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  let body: { role?: unknown; permission?: unknown; granted?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  const { role, permission, granted } = body;

  if (typeof role !== "string" || !ROLE_KEYS.has(role)) {
    return NextResponse.json({ error: "Invalid role." }, { status: 400 });
  }
  if (typeof permission !== "string" || !SCOPE_KEYS.has(permission)) {
    return NextResponse.json({ error: "Invalid permission." }, { status: 400 });
  }
  if (typeof granted !== "boolean") {
    return NextResponse.json(
      { error: "`granted` must be a boolean." },
      { status: 400 },
    );
  }

  try {
    await setPermission(role, permission, granted);
    invalidatePermissionCache();
  } catch (error) {
    console.error("POST /api/admin/permissions failed:", error);
    return NextResponse.json(
      { error: "Failed to update permission." },
      { status: 500 },
    );
  }

  return NextResponse.json({ success: true });
}

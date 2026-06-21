import { NextResponse } from "next/server";

import {
  getHardcodedDefault,
  getViewerContextFromRequest,
  invalidatePermissionCache,
  type PermissionMatrixRole,
} from "@/lib/permissions";
import { listAllGrants, setPermission } from "@/lib/role-permissions-store";
import { PERMISSION_SCOPES } from "@/lib/permission-scopes";
import {
  COURT_PERMISSION_ROLE_KEYS,
  formatCourtPermissionRoleDisplay,
  isCourtPermissionRoleKey,
} from "@/lib/court-permission-roles";
import { ROLE_HIERARCHY, formatRoleDisplay } from "@/lib/roles";
import { fireWebhookEvent } from "@/lib/discord-webhook";

const PERMISSION_ROLE_KEYS = new Set<string>([
  ...ROLE_HIERARCHY,
  ...COURT_PERMISSION_ROLE_KEYS,
]);
const SCOPE_KEYS = new Set<string>(PERMISSION_SCOPES);

function formatPermissionRoleDisplay(role: string): string {
  if (isCourtPermissionRoleKey(role)) {
    return formatCourtPermissionRoleDisplay(role);
  }
  return formatRoleDisplay(role);
}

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

    // Built-in defaults per (role, scope) so the UI can show a third "default"
    // state for cells that have no explicit saved grant.
    const defaults: Record<string, Record<string, boolean>> = {};
    for (const role of PERMISSION_ROLE_KEYS) {
      const row: Record<string, boolean> = {};
      for (const scope of PERMISSION_SCOPES) {
        row[scope] = getHardcodedDefault(role as PermissionMatrixRole, scope);
      }
      defaults[role] = row;
    }

    return NextResponse.json({ grants, defaults });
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

  if (typeof role !== "string" || !PERMISSION_ROLE_KEYS.has(role)) {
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

    // Fire-and-forget: notify subscribed Discord webhooks. Never throws.
    void fireWebhookEvent("permissions.changed", {
      title: "Permission changed",
      color: granted ? 0x22c55e : 0xef4444,
      fields: [
        { name: "Role", value: formatPermissionRoleDisplay(role), inline: true },
        { name: "Permission", value: permission, inline: true },
        { name: "Granted", value: granted ? "Yes" : "No", inline: true },
      ],
      footer: "Permissions",
    });
  } catch (error) {
    console.error("POST /api/admin/permissions failed:", error);
    return NextResponse.json(
      { error: "Failed to update permission." },
      { status: 500 },
    );
  }

  return NextResponse.json({ success: true });
}

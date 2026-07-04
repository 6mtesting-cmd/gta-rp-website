import { NextResponse } from "next/server";

import { logError, type ErrorLogInput } from "@/lib/error-store";
import { isErrorCategory, isErrorSeverity } from "@/lib/error-codes";
import { requirePermission } from "@/lib/permissions";
import { getClientIp } from "@/lib/rate-limit";

// Internal logging endpoint for staff/admin tooling. Server code should call
// logError directly; exposing this as a public write endpoint lets attackers
// poison incident data and trigger alert webhooks.
export async function POST(request: Request) {
  const auth = await requirePermission(request, "errors.view");
  if ("error" in auth) return auth.error;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  const code = typeof body.code === "string" ? body.code : null;
  const category = body.category;
  const severity = body.severity;
  const userMessage =
    typeof body.userMessage === "string" ? body.userMessage : null;
  const adminMessage =
    typeof body.adminMessage === "string" ? body.adminMessage : null;

  if (
    !code ||
    !isErrorCategory(category) ||
    !isErrorSeverity(severity) ||
    !userMessage ||
    !adminMessage
  ) {
    return NextResponse.json(
      { error: "Missing or invalid error fields." },
      { status: 400 },
    );
  }

  const input: ErrorLogInput = {
    code,
    category,
    severity,
    userMessage,
    adminMessage,
    details: body.details ?? undefined,
    userId: auth.ctx.userId,
    discordId: auth.ctx.discordId,
    ipAddress: getClientIp(request),
    userAgent: request.headers.get("user-agent") ?? undefined,
    path: typeof body.path === "string" ? body.path : undefined,
  };

  await logError(input);

  return NextResponse.json({ success: true });
}

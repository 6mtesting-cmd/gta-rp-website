import { NextResponse } from "next/server";

import { logError, type ErrorLogInput } from "@/lib/error-store";
import { isErrorCategory, isErrorSeverity } from "@/lib/error-codes";

// Internal logging endpoint. No auth required — any part of the app (including
// the client) may post errors here. logError swallows its own failures, so this
// route always resolves quickly and never leaks internals.
export async function POST(request: Request) {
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
    userId: typeof body.userId === "number" ? body.userId : undefined,
    discordId: typeof body.discordId === "string" ? body.discordId : undefined,
    ipAddress:
      typeof body.ipAddress === "string" ? body.ipAddress : undefined,
    userAgent:
      typeof body.userAgent === "string"
        ? body.userAgent
        : (request.headers.get("user-agent") ?? undefined),
    path: typeof body.path === "string" ? body.path : undefined,
  };

  await logError(input);

  return NextResponse.json({ success: true });
}

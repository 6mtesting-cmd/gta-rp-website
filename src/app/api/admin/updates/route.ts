import { NextResponse } from "next/server";

import { requirePermission } from "@/lib/permissions";
import {
  createManualSiteUpdate,
  deleteManualSiteUpdate,
  listManualSiteUpdates,
  updateManualSiteUpdate,
} from "@/lib/site-updates-store";

function parseBodyParagraphs(value: unknown): string[] {
  if (typeof value === "string") {
    return value
      .split(/\n\s*\n/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean);
  }
  if (Array.isArray(value)) {
    return value
      .filter((item): item is string => typeof item === "string")
      .map((paragraph) => paragraph.trim())
      .filter(Boolean);
  }
  return [];
}

function parseUpdateInput(body: Record<string, unknown>) {
  if (typeof body.title !== "string" || !body.title.trim()) {
    return { error: "Title is required." as const };
  }
  if (typeof body.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(body.date)) {
    return { error: "Date must be YYYY-MM-DD." as const };
  }
  if (typeof body.summary !== "string" || !body.summary.trim()) {
    return { error: "Summary is required." as const };
  }

  return {
    input: {
      title: body.title,
      date: body.date,
      summary: body.summary,
      body: parseBodyParagraphs(body.body),
    },
  };
}

export async function GET(request: Request) {
  const gate = await requirePermission(request, "settings.manage");
  if (gate.error) return gate.error;

  try {
    const updates = await listManualSiteUpdates();
    return NextResponse.json({ updates });
  } catch (error) {
    console.error("GET /api/admin/updates failed:", error);
    return NextResponse.json({ error: "Failed to load updates." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const gate = await requirePermission(request, "settings.manage");
  if (gate.error) return gate.error;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = parseUpdateInput(body);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const update = await createManualSiteUpdate(parsed.input);
    return NextResponse.json({ update }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/updates failed:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to create update.",
      },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  const gate = await requirePermission(request, "settings.manage");
  if (gate.error) return gate.error;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const id = Number.parseInt(String(body.id ?? ""), 10);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Valid update id is required." }, { status: 400 });
  }

  const parsed = parseUpdateInput(body);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const update = await updateManualSiteUpdate(id, parsed.input);
    return NextResponse.json({ update });
  } catch (error) {
    console.error("PATCH /api/admin/updates failed:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to update post.",
      },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  const gate = await requirePermission(request, "settings.manage");
  if (gate.error) return gate.error;

  const url = new URL(request.url);
  const id = Number.parseInt(url.searchParams.get("id") ?? "", 10);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Valid update id is required." }, { status: 400 });
  }

  try {
    await deleteManualSiteUpdate(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/admin/updates failed:", error);
    return NextResponse.json({ error: "Failed to delete update." }, { status: 500 });
  }
}

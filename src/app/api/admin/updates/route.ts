import { NextResponse } from "next/server";

import { requirePermission } from "@/lib/permissions";
import {
  createManualSiteUpdate,
  deleteManualSiteUpdate,
  listManualSiteUpdates,
} from "@/lib/site-updates-store";

export async function GET(request: Request) {
  const gate = await requirePermission(request, "settings.manage");
  if (gate.error) return gate.error;

  try {
    const updates = await listManualSiteUpdates();
    return NextResponse.json({ updates });
  } catch (error) {
    console.error("GET /api/admin/updates failed:", error);
    return NextResponse.json(
      { error: "Failed to load updates." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const gate = await requirePermission(request, "settings.manage");
  if (gate.error) return gate.error;

  let body: {
    title?: unknown;
    date?: unknown;
    summary?: unknown;
    body?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (typeof body.title !== "string" || !body.title.trim()) {
    return NextResponse.json({ error: "Title is required." }, { status: 400 });
  }
  if (typeof body.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(body.date)) {
    return NextResponse.json(
      { error: "Date must be YYYY-MM-DD." },
      { status: 400 },
    );
  }
  if (typeof body.summary !== "string" || !body.summary.trim()) {
    return NextResponse.json({ error: "Summary is required." }, { status: 400 });
  }
  if (!Array.isArray(body.body)) {
    return NextResponse.json(
      { error: "Body must be an array of paragraphs." },
      { status: 400 },
    );
  }

  const paragraphs = body.body.filter(
    (item): item is string => typeof item === "string" && item.trim().length > 0,
  );
  if (paragraphs.length === 0) {
    return NextResponse.json(
      { error: "At least one body paragraph is required." },
      { status: 400 },
    );
  }

  try {
    const update = await createManualSiteUpdate({
      title: body.title,
      date: body.date,
      summary: body.summary,
      body: paragraphs,
    });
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
    return NextResponse.json(
      { error: "Failed to delete update." },
      { status: 500 },
    );
  }
}

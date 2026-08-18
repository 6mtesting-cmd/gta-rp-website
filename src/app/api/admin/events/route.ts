import { NextResponse } from "next/server";

import {
  createCommunityEvent,
  deleteCommunityEvent,
  listCommunityEvents,
  normalizeCommunityEventHref,
  updateCommunityEvent,
} from "@/lib/community-events-store";
import { requirePermission } from "@/lib/permissions";

function parseEventInput(body: Record<string, unknown>) {
  if (typeof body.title !== "string" || !body.title.trim()) {
    return { error: "Title is required." as const };
  }
  if (typeof body.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(body.date)) {
    return { error: "Date must be YYYY-MM-DD." as const };
  }
  if (typeof body.description !== "string" || !body.description.trim()) {
    return { error: "Description is required." as const };
  }

  const rawHref = typeof body.href === "string" ? body.href : null;
  const href = normalizeCommunityEventHref(rawHref);
  if (rawHref?.trim() && !href) {
    return { error: "Event link must be an HTTP or HTTPS URL." as const };
  }

  return {
    input: {
      title: body.title,
      date: body.date,
      description: body.description,
      time: typeof body.time === "string" ? body.time : null,
      location: typeof body.location === "string" ? body.location : null,
      href,
    },
  };
}

export async function GET(request: Request) {
  const gate = await requirePermission(request, "settings.manage");
  if (gate.error) return gate.error;

  try {
    const events = await listCommunityEvents();
    return NextResponse.json({ events });
  } catch (error) {
    console.error("GET /api/admin/events failed:", error);
    return NextResponse.json({ error: "Failed to load events." }, { status: 500 });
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

  const parsed = parseEventInput(body);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const event = await createCommunityEvent(parsed.input);
    return NextResponse.json({ event }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/events failed:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to create event.",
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
    return NextResponse.json({ error: "Valid event id is required." }, { status: 400 });
  }

  const parsed = parseEventInput(body);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const event = await updateCommunityEvent(id, parsed.input);
    return NextResponse.json({ event });
  } catch (error) {
    console.error("PATCH /api/admin/events failed:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to update event.",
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
    return NextResponse.json({ error: "Valid event id is required." }, { status: 400 });
  }

  try {
    await deleteCommunityEvent(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/admin/events failed:", error);
    return NextResponse.json({ error: "Failed to delete event." }, { status: 500 });
  }
}

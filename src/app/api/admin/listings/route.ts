import { NextResponse } from "next/server";

import {
  createListing,
  deleteListing,
  listListings,
  updateListing,
} from "@/lib/listings-store";
import {
  parseListingKind,
  parseListingStatus,
} from "@/lib/listings";
import { requirePermission } from "@/lib/permissions";

function parseListingInput(body: Record<string, unknown>) {
  const kind = parseListingKind(body.kind);
  if (!kind) return { error: "Choose real estate or business." as const };

  if (typeof body.name !== "string" || !body.name.trim()) {
    return { error: "Name is required." as const };
  }
  if (typeof body.summary !== "string" || !body.summary.trim()) {
    return { error: "Summary is required." as const };
  }

  const status = parseListingStatus(body.status) ?? "available";
  const sortOrder = Number.parseInt(String(body.sortOrder ?? "0"), 10);

  return {
    input: {
      kind,
      name: body.name,
      summary: body.summary,
      description: typeof body.description === "string" ? body.description : "",
      location: typeof body.location === "string" ? body.location : null,
      price: typeof body.price === "string" ? body.price : null,
      status,
      imageUrl: typeof body.imageUrl === "string" ? body.imageUrl : null,
      sortOrder: Number.isFinite(sortOrder) ? sortOrder : 0,
    },
  };
}

export async function GET(request: Request) {
  const gate = await requirePermission(request, "settings.manage");
  if (gate.error) return gate.error;

  try {
    const listings = await listListings();
    return NextResponse.json({ listings });
  } catch (error) {
    console.error("GET /api/admin/listings failed:", error);
    return NextResponse.json({ error: "Failed to load listings." }, { status: 500 });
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

  const parsed = parseListingInput(body);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const listing = await createListing(parsed.input);
    return NextResponse.json({ listing }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/listings failed:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to create listing.",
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
    return NextResponse.json({ error: "Valid listing id is required." }, { status: 400 });
  }

  const parsed = parseListingInput(body);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const listing = await updateListing(id, parsed.input);
    return NextResponse.json({ listing });
  } catch (error) {
    console.error("PATCH /api/admin/listings failed:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to update listing.",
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
    return NextResponse.json({ error: "Valid listing id is required." }, { status: 400 });
  }

  try {
    await deleteListing(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/admin/listings failed:", error);
    return NextResponse.json({ error: "Failed to delete listing." }, { status: 500 });
  }
}

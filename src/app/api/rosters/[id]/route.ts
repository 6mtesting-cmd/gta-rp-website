import { NextResponse } from "next/server";

import { getViewerContextFromRequest } from "@/lib/permissions";
import { deleteRoster, getRosterById, updateRoster } from "@/lib/rosters-store";

type RouteContext = { params: Promise<{ id: string }> };

const NAME_MAX = 80;
const DESCRIPTION_MAX = 500;

function parseId(raw: string): number | null {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

export async function DELETE(request: Request, context: RouteContext) {
  const ctx = await getViewerContextFromRequest(request);
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!ctx.isWebmaster) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const { id: rawId } = await context.params;
  const id = parseId(rawId);
  if (id === null) {
    return NextResponse.json({ error: "Invalid roster id." }, { status: 400 });
  }

  const roster = await getRosterById(id);
  if (!roster) {
    return NextResponse.json({ error: "Roster not found." }, { status: 404 });
  }

  try {
    await deleteRoster(id);
  } catch (error) {
    console.error("Failed to delete roster:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }

  return NextResponse.json({ success: true });
}

export async function PATCH(request: Request, context: RouteContext) {
  const ctx = await getViewerContextFromRequest(request);
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!ctx.isAdmin) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const { id: rawId } = await context.params;
  const id = parseId(rawId);
  if (id === null) {
    return NextResponse.json({ error: "Invalid roster id." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  const payload = (body ?? {}) as {
    name?: unknown;
    description?: unknown;
    sortOrder?: unknown;
  };

  const patch: {
    name?: string;
    description?: string | null;
    sortOrder?: number;
  } = {};

  if (payload.name !== undefined) {
    if (typeof payload.name !== "string") {
      return NextResponse.json({ error: "Name must be text." }, { status: 400 });
    }
    const name = payload.name.trim();
    if (!name) {
      return NextResponse.json({ error: "Name is required." }, { status: 400 });
    }
    if (name.length > NAME_MAX) {
      return NextResponse.json(
        { error: `Name must be ${NAME_MAX} characters or fewer.` },
        { status: 400 },
      );
    }
    patch.name = name;
  }

  if (payload.description !== undefined) {
    if (payload.description === null) {
      patch.description = null;
    } else if (typeof payload.description === "string") {
      const trimmed = payload.description.trim();
      if (trimmed.length > DESCRIPTION_MAX) {
        return NextResponse.json(
          {
            error: `Description must be ${DESCRIPTION_MAX} characters or fewer.`,
          },
          { status: 400 },
        );
      }
      patch.description = trimmed || null;
    } else {
      return NextResponse.json(
        { error: "Description must be text." },
        { status: 400 },
      );
    }
  }

  if (payload.sortOrder !== undefined) {
    if (
      typeof payload.sortOrder !== "number" ||
      !Number.isInteger(payload.sortOrder)
    ) {
      return NextResponse.json(
        { error: "Sort order must be an integer." },
        { status: 400 },
      );
    }
    patch.sortOrder = payload.sortOrder;
  }

  const roster = await getRosterById(id);
  if (!roster) {
    return NextResponse.json({ error: "Roster not found." }, { status: 404 });
  }

  try {
    await updateRoster(id, patch);
  } catch (error) {
    console.error("Failed to update roster:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }

  return NextResponse.json({ success: true });
}

import { NextResponse } from "next/server";

import { getViewerContextFromRequest } from "@/lib/permissions";
import { createType, listAllTypes } from "@/lib/application-store";
import {
  validateTypeInput,
  type RawTypePayload,
} from "@/lib/application-type-validation";

async function requireAdmin(request: Request) {
  const ctx = await getViewerContextFromRequest(request);
  if (!ctx) {
    return {
      error: NextResponse.json({ error: "Unauthorized." }, { status: 401 }),
    };
  }
  if (!ctx.scopes.includes("applications.manage")) {
    return {
      error: NextResponse.json({ error: "Forbidden." }, { status: 403 }),
    };
  }
  return { ctx };
}

// Admin: list every application type (open and closed) for management.
export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if ("error" in auth) return auth.error;

  try {
    const types = await listAllTypes();
    return NextResponse.json({ types });
  } catch (error) {
    console.error("Failed to list application types:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}

// Admin: create a new application type.
export async function POST(request: Request) {
  const auth = await requireAdmin(request);
  if ("error" in auth) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  const result = validateTypeInput(body as RawTypePayload, { requireSlug: true });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  try {
    const created = await createType({
      slug: result.value.slug as string,
      name: result.value.name as string,
      category: result.value.category,
      description: result.value.description,
      requirements: result.value.requirements,
      questions: result.value.questions,
      requiredRole: result.value.requiredRole,
      isOpen: result.value.isOpen,
      sortOrder: result.value.sortOrder,
      discordChannelId: result.value.discordChannelId,
    });

    if (!created.ok) {
      return NextResponse.json(
        { error: "An application type with that slug already exists." },
        { status: 409 },
      );
    }

    return NextResponse.json({ type: created.type }, { status: 201 });
  } catch (error) {
    console.error("Failed to create application type:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}

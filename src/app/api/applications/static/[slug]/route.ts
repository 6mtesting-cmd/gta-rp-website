import { NextResponse } from "next/server";

import { getViewerContextFromRequest } from "@/lib/permissions";
import {
  deleteType,
  getTypeUsage,
  isApplicationTypeInUseError,
  updateType,
  type ApplicationTypePatch,
} from "@/lib/application-store";
import {
  validateTypeInput,
  type RawTypePayload,
} from "@/lib/application-type-validation";

type RouteContext = { params: Promise<{ slug: string }> };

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

// Admin: update an application type. Only the keys present in the body are
// changed (slug is immutable here — it's the addressing key).
export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireAdmin(request);
  if ("error" in auth) return auth.error;

  const { slug } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  const payload = (body ?? {}) as Record<string, unknown>;
  const result = validateTypeInput(payload as RawTypePayload, {
    requireSlug: false,
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  // Build a patch from only the keys the caller actually supplied, so unset
  // fields aren't reset to their validator defaults.
  const patch: ApplicationTypePatch = {};
  if ("name" in payload && result.value.name !== undefined) patch.name = result.value.name;
  if ("category" in payload) patch.category = result.value.category;
  if ("description" in payload) patch.description = result.value.description;
  if ("requirements" in payload) patch.requirements = result.value.requirements;
  if ("questions" in payload) patch.questions = result.value.questions;
  if ("requiredRole" in payload) patch.requiredRole = result.value.requiredRole;
  if ("isOpen" in payload) patch.isOpen = result.value.isOpen;
  if ("sortOrder" in payload) patch.sortOrder = result.value.sortOrder;
  if ("discordChannelId" in payload) {
    patch.discordChannelId = result.value.discordChannelId;
  }

  try {
    const updated = await updateType(slug, patch);
    if (!updated) {
      return NextResponse.json(
        { error: "Application type not found." },
        { status: 404 },
      );
    }
    return NextResponse.json({ type: updated });
  } catch (error) {
    console.error("Failed to update application type:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}

// Admin: delete an application type by slug.
export async function DELETE(request: Request, context: RouteContext) {
  const auth = await requireAdmin(request);
  if ("error" in auth) return auth.error;

  const { slug } = await context.params;

  try {
    const usage = await getTypeUsage(slug);
    if (usage.submissionCount > 0 || usage.draftCount > 0) {
      return NextResponse.json(
        {
          error:
            "This application type has submissions or drafts. Close it instead to preserve application history.",
          usage,
        },
        { status: 409 },
      );
    }

    await deleteType(slug);
  } catch (error) {
    if (isApplicationTypeInUseError(error)) {
      return NextResponse.json(
        {
          error:
            "This application type has submissions or drafts. Close it instead to preserve application history.",
        },
        { status: 409 },
      );
    }

    console.error("Failed to delete application type:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }

  return NextResponse.json({ success: true });
}

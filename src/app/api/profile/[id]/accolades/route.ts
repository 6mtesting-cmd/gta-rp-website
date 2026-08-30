import { NextResponse } from "next/server";

import { canGrantProfileAccolade, canManageProfileAccolades } from "@/lib/accolades-auth";
import {
  addProfileAccolade,
  normalizeAccoladeLabel,
} from "@/lib/accolades-store";
import { isRedactedAccolade } from "@/lib/manual-accolades";
import { createNotification } from "@/lib/notifications-store";
import { getViewerContextFromRequest } from "@/lib/permissions";
import { getStaffUserByDiscordId } from "@/lib/staff-users";

type RouteContext = { params: Promise<{ id: string }> };

const DISCORD_ID = /^\d{17,20}$/;

async function authorizeAccoladeManager(request: Request) {
  const ctx = await getViewerContextFromRequest(request);
  if (!ctx) {
    return {
      error: NextResponse.json({ error: "Unauthorized." }, { status: 401 }),
    };
  }
  if (!canManageProfileAccolades(ctx.role, ctx.isWebmaster)) {
    return {
      error: NextResponse.json({ error: "Forbidden." }, { status: 403 }),
    };
  }
  return { ctx };
}

export async function POST(request: Request, context: RouteContext) {
  const auth = await authorizeAccoladeManager(request);
  if ("error" in auth) return auth.error;

  const { id: discordId } = await context.params;
  if (!DISCORD_ID.test(discordId)) {
    return NextResponse.json({ error: "Invalid profile id." }, { status: 400 });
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

  const labelResult = normalizeAccoladeLabel(
    (body as { label?: unknown })?.label,
  );
  if (!labelResult.ok) {
    return NextResponse.json({ error: labelResult.error }, { status: 400 });
  }

  if (
    !canGrantProfileAccolade(
      labelResult.label,
      auth.ctx.discordId,
      auth.ctx.role,
      auth.ctx.isWebmaster,
    )
  ) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const target = await getStaffUserByDiscordId(discordId);
  if (!target) {
    return NextResponse.json({ error: "Profile not found." }, { status: 404 });
  }

  try {
    const result = await addProfileAccolade(
      target.id,
      labelResult.label,
      auth.ctx.userId,
    );

    if (!result.ok) {
      return NextResponse.json(
        { error: result.message },
        { status: result.reason === "duplicate" ? 409 : 503 },
      );
    }

    if (!isRedactedAccolade(result.accolade.label)) {
      await createNotification({
        userId: target.id,
        type: "accolade",
        message: `You received the "${result.accolade.label}" accolade.`,
        link: `/profile/${discordId}`,
      });
    }

    return NextResponse.json({
      success: true,
      accolade: {
        id: result.accolade.id,
        label: result.accolade.label,
        kind: isRedactedAccolade(result.accolade.label)
          ? "classified"
          : "manual",
        color: null,
        grantedAt: result.accolade.createdAt,
      },
    });
  } catch (error) {
    console.error("Failed to add profile accolade:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}

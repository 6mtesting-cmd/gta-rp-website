import { NextResponse } from "next/server";

import {
  canManageProfileAccolades,
  canRemoveProfileAccolade,
} from "@/lib/accolades-auth";
import {
  getProfileAccolade,
  removeProfileAccolade,
} from "@/lib/accolades-store";
import { getViewerContextFromRequest } from "@/lib/permissions";
import { getStaffUserByDiscordId } from "@/lib/staff-users";

type RouteContext = {
  params: Promise<{ id: string; accoladeId: string }>;
};

const DISCORD_ID = /^\d{17,20}$/;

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
  if (!canManageProfileAccolades(ctx.role, ctx.isWebmaster)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const { id: discordId, accoladeId: rawAccoladeId } = await context.params;
  if (!DISCORD_ID.test(discordId)) {
    return NextResponse.json({ error: "Invalid profile id." }, { status: 400 });
  }

  const accoladeId = parseId(rawAccoladeId);
  if (accoladeId === null) {
    return NextResponse.json({ error: "Invalid accolade id." }, { status: 400 });
  }

  const target = await getStaffUserByDiscordId(discordId);
  if (!target) {
    return NextResponse.json({ error: "Profile not found." }, { status: 404 });
  }

  const accolade = await getProfileAccolade(accoladeId, target.id);
  if (!accolade) {
    return NextResponse.json({ error: "Accolade not found." }, { status: 404 });
  }

  if (
    !canRemoveProfileAccolade(
      accolade.label,
      ctx.discordId,
      ctx.role,
      ctx.isWebmaster,
    )
  ) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  try {
    const removed = await removeProfileAccolade(accoladeId, target.id);
    if (!removed) {
      return NextResponse.json({ error: "Accolade not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to remove profile accolade:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}

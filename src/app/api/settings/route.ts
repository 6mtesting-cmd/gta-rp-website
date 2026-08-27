import { NextResponse } from "next/server";

import { requirePermission } from "@/lib/permissions";
import {
  getSiteSettings,
  normalizeDiscordInviteUrl,
  updateSiteSettings,
  type SiteSettings,
} from "@/lib/settings-store";
import { fireWebhookEvent } from "@/lib/discord-webhook";

// GET: the current site settings. Public-safe — these are site-wide,
// non-sensitive values (name, tagline, invite, flags) used to render the UI.
export async function GET() {
  try {
    const settings = await getSiteSettings();
    return NextResponse.json({ settings });
  } catch (error) {
    console.error("GET /api/settings failed:", error);
    return NextResponse.json(
      { error: "Failed to load settings." },
      { status: 500 },
    );
  }
}

// PATCH: update site settings. Gated behind settings.manage. Accepts a partial
// SiteSettings body; only recognized fields are applied.
export async function PATCH(request: Request) {
  const gate = await requirePermission(request, "settings.manage");
  if (gate.error) return gate.error;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  const partial: Partial<SiteSettings> = {};

  if ("maintenanceMode" in body) {
    if (typeof body.maintenanceMode !== "boolean") {
      return NextResponse.json(
        { error: "`maintenanceMode` must be a boolean." },
        { status: 400 },
      );
    }
    partial.maintenanceMode = body.maintenanceMode;
  }
  if ("registrationOpen" in body) {
    if (typeof body.registrationOpen !== "boolean") {
      return NextResponse.json(
        { error: "`registrationOpen` must be a boolean." },
        { status: 400 },
      );
    }
    partial.registrationOpen = body.registrationOpen;
  }
  if ("siteName" in body) {
    if (typeof body.siteName !== "string") {
      return NextResponse.json(
        { error: "`siteName` must be a string." },
        { status: 400 },
      );
    }
    partial.siteName = body.siteName.trim();
  }
  if ("tagline" in body) {
    if (typeof body.tagline !== "string") {
      return NextResponse.json(
        { error: "`tagline` must be a string." },
        { status: 400 },
      );
    }
    partial.tagline = body.tagline.trim();
  }
  if ("discordInvite" in body) {
    if (typeof body.discordInvite !== "string") {
      return NextResponse.json(
        { error: "`discordInvite` must be a string." },
        { status: 400 },
      );
    }
    const discordInvite = normalizeDiscordInviteUrl(body.discordInvite);
    if (!discordInvite) {
      return NextResponse.json(
        { error: "`discordInvite` must be a valid Discord HTTPS invite URL." },
        { status: 400 },
      );
    }
    partial.discordInvite = discordInvite;
  }
  if ("announcement" in body) {
    if (typeof body.announcement !== "string") {
      return NextResponse.json(
        { error: "`announcement` must be a string." },
        { status: 400 },
      );
    }
    partial.announcement = body.announcement.trim();
  }
  if ("featuredMemberIds" in body) {
    if (typeof body.featuredMemberIds !== "string") {
      return NextResponse.json(
        { error: "`featuredMemberIds` must be a string." },
        { status: 400 },
      );
    }
    partial.featuredMemberIds = body.featuredMemberIds.trim();
  }

  if (Object.keys(partial).length === 0) {
    return NextResponse.json(
      { error: "No valid settings provided." },
      { status: 400 },
    );
  }

  try {
    await updateSiteSettings(partial); // invalidates the cache internally
    const settings = await getSiteSettings();

    // Fire-and-forget: notify subscribed Discord webhooks. Never throws.
    void fireWebhookEvent("settings.changed", {
      title: "Site settings updated",
      description: `Changed: ${Object.keys(partial).join(", ")}`,
      footer: "Settings",
    });

    return NextResponse.json({ settings });
  } catch (error) {
    console.error("PATCH /api/settings failed:", error);
    return NextResponse.json(
      { error: "Failed to update settings." },
      { status: 500 },
    );
  }
}

import { NextResponse } from "next/server";

import { requirePermission } from "@/lib/permissions";
import {
  getWebhook,
  updateWebhook,
  deleteWebhook,
  type WebhookPatch,
} from "@/lib/webhooks-store";
import { isDiscordWebhookUrl } from "@/lib/discord-webhook";
import { WEBHOOK_EVENTS, type WebhookEvent } from "@/lib/webhook-types";

type RouteContext = { params: Promise<{ id: string }> };

const NAME_MAX = 100;

function parseId(raw: string): number | null {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

function parseEvents(raw: unknown): WebhookEvent[] | null {
  if (!Array.isArray(raw)) return null;
  const known = new Set<string>(WEBHOOK_EVENTS);
  const events: WebhookEvent[] = [];
  for (const item of raw) {
    if (typeof item !== "string" || !known.has(item)) return null;
    if (!events.includes(item as WebhookEvent)) events.push(item as WebhookEvent);
  }
  return events;
}

// PATCH: update a webhook's name, url, events, or enabled flag.
export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requirePermission(request, "webhooks.manage");
  if ("error" in auth) return auth.error;

  const { id: rawId } = await context.params;
  const id = parseId(rawId);
  if (id === null) {
    return NextResponse.json({ error: "Invalid identifier." }, { status: 400 });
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
    url?: unknown;
    events?: unknown;
    enabled?: unknown;
  };

  const patch: WebhookPatch = {};

  if (payload.name !== undefined) {
    if (typeof payload.name !== "string" || !payload.name.trim()) {
      return NextResponse.json({ error: "A name is required." }, { status: 400 });
    }
    const name = payload.name.trim();
    if (name.length > NAME_MAX) {
      return NextResponse.json(
        { error: `Name must be ${NAME_MAX} characters or fewer.` },
        { status: 400 },
      );
    }
    patch.name = name;
  }

  if (payload.url !== undefined) {
    if (
      typeof payload.url !== "string" ||
      !isDiscordWebhookUrl(payload.url.trim())
    ) {
      return NextResponse.json(
        { error: "A valid Discord webhook URL is required." },
        { status: 400 },
      );
    }
    patch.url = payload.url.trim();
  }

  if (payload.events !== undefined) {
    const events = parseEvents(payload.events);
    if (events === null) {
      return NextResponse.json(
        { error: "Events must be a list of valid event keys." },
        { status: 400 },
      );
    }
    patch.events = events;
  }

  if (payload.enabled !== undefined) {
    if (typeof payload.enabled !== "boolean") {
      return NextResponse.json(
        { error: "Enabled must be a boolean." },
        { status: 400 },
      );
    }
    patch.enabled = payload.enabled;
  }

  try {
    const webhook = await updateWebhook(id, patch);
    if (!webhook) {
      return NextResponse.json(
        { error: "Webhook not found." },
        { status: 404 },
      );
    }
    return NextResponse.json({ webhook });
  } catch (error) {
    console.error("Failed to update webhook:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}

// DELETE: remove a webhook.
export async function DELETE(request: Request, context: RouteContext) {
  const auth = await requirePermission(request, "webhooks.manage");
  if ("error" in auth) return auth.error;

  const { id: rawId } = await context.params;
  const id = parseId(rawId);
  if (id === null) {
    return NextResponse.json({ error: "Invalid identifier." }, { status: 400 });
  }

  try {
    const existing = await getWebhook(id);
    if (!existing) {
      return NextResponse.json(
        { error: "Webhook not found." },
        { status: 404 },
      );
    }
    await deleteWebhook(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete webhook:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}

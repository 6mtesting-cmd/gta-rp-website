import { NextResponse } from "next/server";

import { requirePermission } from "@/lib/permissions";
import { listWebhooks, createWebhook } from "@/lib/webhooks-store";
import { isDiscordWebhookUrl } from "@/lib/discord-webhook";
import { WEBHOOK_EVENTS, type WebhookEvent } from "@/lib/webhook-types";

const NAME_MAX = 100;

// Validate that an unknown value is an array of known event keys.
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

// GET: list all configured webhooks.
export async function GET(request: Request) {
  const auth = await requirePermission(request, "webhooks.manage");
  if ("error" in auth) return auth.error;

  try {
    const webhooks = await listWebhooks();
    return NextResponse.json({ webhooks });
  } catch (error) {
    console.error("Failed to list webhooks:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}

// POST: create a webhook. Validates name, Discord webhook URL, and event keys.
export async function POST(request: Request) {
  const auth = await requirePermission(request, "webhooks.manage");
  if ("error" in auth) return auth.error;
  const ctx = auth.ctx;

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
  };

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

  if (typeof payload.url !== "string" || !isDiscordWebhookUrl(payload.url.trim())) {
    return NextResponse.json(
      { error: "A valid Discord webhook URL is required." },
      { status: 400 },
    );
  }
  const url = payload.url.trim();

  const events = parseEvents(payload.events);
  if (events === null) {
    return NextResponse.json(
      { error: "Events must be a list of valid event keys." },
      { status: 400 },
    );
  }

  try {
    const webhook = await createWebhook({
      name,
      url,
      events,
      createdBy: ctx.userId,
    });
    return NextResponse.json({ webhook }, { status: 201 });
  } catch (error) {
    console.error("Failed to create webhook:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}

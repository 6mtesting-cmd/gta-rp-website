import { NextResponse } from "next/server";

import { requirePermission } from "@/lib/permissions";
import { getWebhook } from "@/lib/webhooks-store";
import { sendTestWebhook } from "@/lib/discord-webhook";

type RouteContext = { params: Promise<{ id: string }> };

function parseId(raw: string): number | null {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

// POST: send a test embed to this webhook's URL.
export async function POST(request: Request, context: RouteContext) {
  const auth = await requirePermission(request, "webhooks.manage");
  if ("error" in auth) return auth.error;

  const { id: rawId } = await context.params;
  const id = parseId(rawId);
  if (id === null) {
    return NextResponse.json({ error: "Invalid identifier." }, { status: 400 });
  }

  try {
    const webhook = await getWebhook(id);
    if (!webhook) {
      return NextResponse.json(
        { error: "Webhook not found." },
        { status: 404 },
      );
    }
    const result = await sendTestWebhook(webhook.url);
    return NextResponse.json({ ok: result.ok });
  } catch (error) {
    console.error("Failed to send test webhook:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}

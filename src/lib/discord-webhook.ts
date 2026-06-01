// Fires Discord-compatible embed payloads to admin-configured webhooks. Event
// dispatch is fire-and-forget: fireWebhookEvent NEVER throws, so callers in
// request handlers can invoke it without affecting their response.

import { listEnabledWebhooksForEvent } from "./webhooks-store";
import type { WebhookEvent } from "./webhook-types";

export type WebhookEmbed = {
  title: string;
  description?: string;
  url?: string;
  color?: number;
  fields?: { name: string; value: string; inline?: boolean }[];
  footer?: string;
};

// Discord brand color, used as the default embed accent.
const DEFAULT_COLOR = 0x5865f2;

// Whether a URL looks like a Discord webhook endpoint. Accepts the main domain,
// the legacy discordapp.com domain, and the canary/ptb subdomains.
export function isDiscordWebhookUrl(url: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:") return false;

  const host = parsed.hostname.toLowerCase();
  const allowedHosts = [
    "discord.com",
    "discordapp.com",
    "canary.discord.com",
    "ptb.discord.com",
  ];
  if (!allowedHosts.includes(host)) return false;

  return parsed.pathname.startsWith("/api/webhooks/");
}

// Translate our embed shape into Discord's embed JSON.
function toDiscordEmbed(embed: WebhookEmbed) {
  return {
    title: embed.title,
    description: embed.description,
    url: embed.url,
    color: embed.color ?? DEFAULT_COLOR,
    fields: embed.fields?.map((field) => ({
      name: field.name,
      value: field.value,
      inline: field.inline ?? false,
    })),
    footer: embed.footer ? { text: embed.footer } : undefined,
    timestamp: new Date().toISOString(),
  };
}

// POST an embed to a single Discord webhook URL. Returns whether it succeeded.
async function postEmbed(url: string, embed: WebhookEmbed): Promise<boolean> {
  if (!isDiscordWebhookUrl(url)) return false;
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ embeds: [toDiscordEmbed(embed)] }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

// Dispatch an embed to every enabled webhook subscribed to `event`. Swallows
// all errors so a failing webhook can never break the calling request.
export async function fireWebhookEvent(
  event: WebhookEvent,
  embed: WebhookEmbed,
): Promise<void> {
  try {
    const webhooks = await listEnabledWebhooksForEvent(event);
    await Promise.allSettled(
      webhooks.map((webhook) => postEmbed(webhook.url, embed)),
    );
  } catch (error) {
    console.error("Failed to fire webhook event:", error);
  }
}

// Send a sample embed to a URL to confirm it's wired up. Used by the admin
// "Send test" button. Returns ok/failure rather than throwing.
export async function sendTestWebhook(
  url: string,
): Promise<{ ok: boolean }> {
  if (!isDiscordWebhookUrl(url)) return { ok: false };
  const ok = await postEmbed(url, {
    title: "Test webhook",
    description: "This is a test message from your community website. If you can see this, the webhook is configured correctly.",
    color: DEFAULT_COLOR,
    footer: "Webhook test",
  });
  return { ok };
}

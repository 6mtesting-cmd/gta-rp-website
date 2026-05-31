// Repository for admin-configured Discord webhooks. Talks to Supabase via the
// service-role client (RLS is on; this key bypasses it — gating lives in the
// route handlers). Maps between the snake_case DB rows and the camelCase
// Webhook contract in webhook-types.ts.

import { getSupabase } from "./supabase";
import { WEBHOOK_EVENTS, type Webhook, type WebhookEvent } from "./webhook-types";

type WebhookRow = {
  id: number;
  name: string;
  url: string;
  events: string[] | null;
  enabled: boolean;
  created_by: number | null;
  created_at: string;
  updated_at: string;
};

const WEBHOOK_COLUMNS =
  "id, name, url, events, enabled, created_by, created_at, updated_at";

// Keep only valid event keys when reading rows back, so a stray DB value can't
// widen the WebhookEvent[] contract.
function coerceEvents(raw: string[] | null): WebhookEvent[] {
  const known = new Set<string>(WEBHOOK_EVENTS);
  return ((raw ?? []) as string[]).filter((event): event is WebhookEvent =>
    known.has(event),
  );
}

function rowToWebhook(row: WebhookRow): Webhook {
  return {
    id: row.id,
    name: row.name,
    url: row.url,
    events: coerceEvents(row.events),
    enabled: row.enabled,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listWebhooks(): Promise<Webhook[]> {
  const { data, error } = await getSupabase()
    .from("webhooks")
    .select(WEBHOOK_COLUMNS)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return ((data ?? []) as WebhookRow[]).map(rowToWebhook);
}

export async function getWebhook(id: number): Promise<Webhook | null> {
  const { data, error } = await getSupabase()
    .from("webhooks")
    .select(WEBHOOK_COLUMNS)
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  return data ? rowToWebhook(data as WebhookRow) : null;
}

export async function createWebhook(input: {
  name: string;
  url: string;
  events: WebhookEvent[];
  createdBy: number | null;
}): Promise<Webhook> {
  const { data, error } = await getSupabase()
    .from("webhooks")
    .insert({
      name: input.name,
      url: input.url,
      events: input.events,
      created_by: input.createdBy,
    })
    .select(WEBHOOK_COLUMNS)
    .single();

  if (error) throw error;
  return rowToWebhook(data as WebhookRow);
}

export type WebhookPatch = {
  name?: string;
  url?: string;
  events?: WebhookEvent[];
  enabled?: boolean;
};

export async function updateWebhook(
  id: number,
  patch: WebhookPatch,
): Promise<Webhook | null> {
  const update: Record<string, unknown> = {};

  if (patch.name !== undefined) update.name = patch.name;
  if (patch.url !== undefined) update.url = patch.url;
  if (patch.events !== undefined) update.events = patch.events;
  if (patch.enabled !== undefined) update.enabled = patch.enabled;
  update.updated_at = new Date().toISOString();

  const { data, error } = await getSupabase()
    .from("webhooks")
    .update(update)
    .eq("id", id)
    .select(WEBHOOK_COLUMNS)
    .maybeSingle();

  if (error) throw error;
  return data ? rowToWebhook(data as WebhookRow) : null;
}

export async function deleteWebhook(id: number): Promise<void> {
  const { error } = await getSupabase().from("webhooks").delete().eq("id", id);
  if (error) throw error;
}

// Enabled webhooks subscribed to a given event. `events` is a JSONB array, so
// we use the `contains` operator to filter to rows holding the event key.
export async function listEnabledWebhooksForEvent(
  event: WebhookEvent,
): Promise<Webhook[]> {
  const { data, error } = await getSupabase()
    .from("webhooks")
    .select(WEBHOOK_COLUMNS)
    .eq("enabled", true)
    .contains("events", [event]);

  if (error) throw error;
  return ((data ?? []) as WebhookRow[]).map(rowToWebhook);
}

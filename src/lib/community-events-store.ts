import { getSupabase } from "./supabase";
import type { CommunityEvent } from "./community-events";

type CommunityEventRow = {
  id: number;
  slug: string;
  title: string;
  date: string;
  time: string | null;
  description: string;
  location: string | null;
  href: string | null;
};

const SELECT_COLUMNS =
  "id, slug, title, date, time, description, location, href";

function rowToEvent(row: CommunityEventRow): CommunityEvent {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    date: row.date,
    time: row.time ?? undefined,
    description: row.description,
    location: row.location ?? undefined,
    href: normalizeCommunityEventHref(row.href) ?? undefined,
  };
}

function slugifyTitle(title: string): string {
  const base = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || "event";
}

export type CommunityEventInput = {
  title: string;
  date: string;
  time?: string | null;
  description: string;
  location?: string | null;
  href?: string | null;
};

function normalizeOptionalText(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export function normalizeCommunityEventHref(
  value: string | null | undefined,
): string | null {
  const trimmed = normalizeOptionalText(value);
  if (!trimmed) return null;

  try {
    const url = new URL(trimmed);
    if (url.protocol === "http:" || url.protocol === "https:") {
      return url.toString();
    }
  } catch {
    return null;
  }

  return null;
}

function normalizeCommunityEventHrefForWrite(
  value: string | null | undefined,
): string | null {
  const trimmed = normalizeOptionalText(value);
  if (!trimmed) return null;

  const href = normalizeCommunityEventHref(trimmed);
  if (!href) {
    throw new Error("Event link must be an HTTP or HTTPS URL.");
  }
  return href;
}

export async function listCommunityEvents(): Promise<CommunityEvent[]> {
  if (
    !process.env.SUPABASE_URL ||
    !(process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY)
  ) {
    return [];
  }

  try {
    const { data, error } = await getSupabase()
      .from("community_events")
      .select(SELECT_COLUMNS)
      .order("date", { ascending: false })
      .order("id", { ascending: false });

    if (error) throw error;
    return ((data ?? []) as CommunityEventRow[]).map(rowToEvent);
  } catch (error) {
    console.error("listCommunityEvents failed:", error);
    return [];
  }
}

export async function createCommunityEvent(
  input: CommunityEventInput,
): Promise<CommunityEvent> {
  const title = input.title.trim();
  const date = input.date.trim();
  const description = input.description.trim();

  if (!title || !date || !description) {
    throw new Error("Title, date, and description are required.");
  }

  const slug = `${slugifyTitle(title)}-${Date.now()}`;

  const { data, error } = await getSupabase()
    .from("community_events")
    .insert({
      slug,
      title,
      date,
      time: normalizeOptionalText(input.time),
      description,
      location: normalizeOptionalText(input.location),
      href: normalizeCommunityEventHrefForWrite(input.href),
      updated_at: new Date().toISOString(),
    })
    .select(SELECT_COLUMNS)
    .single();

  if (error) throw error;
  return rowToEvent(data as CommunityEventRow);
}

export async function updateCommunityEvent(
  id: number,
  input: CommunityEventInput,
): Promise<CommunityEvent> {
  const title = input.title.trim();
  const date = input.date.trim();
  const description = input.description.trim();

  if (!title || !date || !description) {
    throw new Error("Title, date, and description are required.");
  }

  const { data, error } = await getSupabase()
    .from("community_events")
    .update({
      title,
      date,
      time: normalizeOptionalText(input.time),
      description,
      location: normalizeOptionalText(input.location),
      href: normalizeCommunityEventHrefForWrite(input.href),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select(SELECT_COLUMNS)
    .single();

  if (error) throw error;
  return rowToEvent(data as CommunityEventRow);
}

export async function deleteCommunityEvent(id: number): Promise<void> {
  const { error } = await getSupabase()
    .from("community_events")
    .delete()
    .eq("id", id);

  if (error) throw error;
}

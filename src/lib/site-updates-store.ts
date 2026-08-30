import { getSupabase, isSupabaseConfigured } from "./supabase";
import type { SiteUpdate, SiteUpdateSource } from "./site-updates";

type SiteUpdateRow = {
  id: number;
  slug: string;
  title: string;
  date: string;
  summary: string;
  body: unknown;
  source: SiteUpdateSource;
};

const SELECT_COLUMNS = "id, slug, title, date, summary, body, source";

function parseBody(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function rowToUpdate(row: SiteUpdateRow): SiteUpdate {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    date: row.date,
    summary: row.summary,
    body: parseBody(row.body),
    source: row.source,
  };
}

function slugifyTitle(title: string): string {
  const base = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || "update";
}

export type SiteUpdateInput = {
  title: string;
  date: string;
  summary: string;
  body: string[];
};

export async function listStoredSiteUpdates(): Promise<SiteUpdate[]> {
  if (!isSupabaseConfigured()) return [];

  try {
    const { data, error } = await getSupabase()
      .from("site_updates")
      .select(SELECT_COLUMNS)
      .order("date", { ascending: false })
      .order("id", { ascending: false });

    if (error) throw error;
    return ((data ?? []) as SiteUpdateRow[]).map(rowToUpdate);
  } catch (error) {
    console.error("listStoredSiteUpdates failed:", error);
    return [];
  }
}

export async function listManualSiteUpdates(): Promise<SiteUpdate[]> {
  return (await listStoredSiteUpdates()).filter(
    (update) => update.source === "manual",
  );
}

export async function createManualSiteUpdate(
  input: SiteUpdateInput,
): Promise<SiteUpdate> {
  const title = input.title.trim();
  const date = input.date.trim();
  const summary = input.summary.trim();
  const body = input.body.map((paragraph) => paragraph.trim()).filter(Boolean);

  if (!title || !date || !summary) {
    throw new Error("Title, date, and summary are required.");
  }

  const slug = `${slugifyTitle(title)}-${Date.now()}`;

  const { data, error } = await getSupabase()
    .from("site_updates")
    .insert({
      slug,
      title,
      date,
      summary,
      body,
      source: "manual",
    })
    .select(SELECT_COLUMNS)
    .single();

  if (error) throw error;
  return rowToUpdate(data as SiteUpdateRow);
}

export async function updateManualSiteUpdate(
  id: number,
  input: SiteUpdateInput,
): Promise<SiteUpdate> {
  const title = input.title.trim();
  const date = input.date.trim();
  const summary = input.summary.trim();
  const body = input.body.map((paragraph) => paragraph.trim()).filter(Boolean);

  if (!title || !date || !summary) {
    throw new Error("Title, date, and summary are required.");
  }

  const { data, error } = await getSupabase()
    .from("site_updates")
    .update({
      title,
      date,
      summary,
      body,
    })
    .eq("id", id)
    .eq("source", "manual")
    .select(SELECT_COLUMNS)
    .single();

  if (error) throw error;
  return rowToUpdate(data as SiteUpdateRow);
}

export async function deleteManualSiteUpdate(id: number): Promise<void> {
  const { error } = await getSupabase()
    .from("site_updates")
    .delete()
    .eq("id", id)
    .eq("source", "manual");

  if (error) throw error;
}

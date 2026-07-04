import { getSupabase } from "./supabase";
import type { SiteUpdate } from "./site-updates";

type SiteUpdateRow = {
  id: number;
  slug: string;
  title: string;
  date: string;
  summary: string;
  body: string[] | null;
  source: string | null;
};

function rowToUpdate(row: SiteUpdateRow): SiteUpdate {
  const body = Array.isArray(row.body) ? row.body : [];
  return {
    slug: row.slug,
    title: row.title,
    date: row.date,
    summary: row.summary,
    body,
    source: row.source === "deploy" ? "deploy" : "manual",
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

export type ManualSiteUpdateInput = {
  title: string;
  date: string;
  summary: string;
  body: string[];
};

export async function listStoredSiteUpdates(): Promise<SiteUpdate[]> {
  if (
    !process.env.SUPABASE_URL ||
    !(process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY)
  ) {
    return [];
  }

  try {
    const { data, error } = await getSupabase()
      .from("site_updates")
      .select("slug, title, date, summary, body, source")
      .order("date", { ascending: false })
      .order("id", { ascending: false });

    if (error) throw error;
    return ((data ?? []) as SiteUpdateRow[]).map(rowToUpdate);
  } catch (error) {
    console.error("listStoredSiteUpdates failed:", error);
    return [];
  }
}

export async function listManualSiteUpdates(): Promise<
  (SiteUpdate & { id: number })[]
> {
  if (
    !process.env.SUPABASE_URL ||
    !(process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY)
  ) {
    return [];
  }

  try {
    const { data, error } = await getSupabase()
      .from("site_updates")
      .select("id, slug, title, date, summary, body, source")
      .eq("source", "manual")
      .order("date", { ascending: false })
      .order("id", { ascending: false });

    if (error) throw error;
    return ((data ?? []) as SiteUpdateRow[]).map((row) => ({
      ...rowToUpdate(row),
      id: row.id,
    }));
  } catch (error) {
    console.error("listManualSiteUpdates failed:", error);
    return [];
  }
}

export async function createManualSiteUpdate(
  input: ManualSiteUpdateInput,
): Promise<SiteUpdate & { id: number }> {
  const title = input.title.trim();
  const summary = input.summary.trim();
  const date = input.date.trim();
  const body = input.body.map((paragraph) => paragraph.trim()).filter(Boolean);

  if (!title || !summary || !date || body.length === 0) {
    throw new Error("Title, date, summary, and at least one body paragraph are required.");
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
    .select("id, slug, title, date, summary, body, source")
    .single();

  if (error) throw error;
  const row = data as SiteUpdateRow;
  return { ...rowToUpdate(row), id: row.id };
}

export async function deleteManualSiteUpdate(id: number): Promise<void> {
  const { error } = await getSupabase()
    .from("site_updates")
    .delete()
    .eq("id", id)
    .eq("source", "manual");

  if (error) throw error;
}

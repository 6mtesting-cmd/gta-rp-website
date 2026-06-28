import { getSupabase } from "./supabase";
import type { SiteUpdate } from "./site-updates";

type SiteUpdateRow = {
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

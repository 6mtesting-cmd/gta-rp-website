import type { SiteUpdate } from "./site-updates";
import { SITE_UPDATES } from "./site-updates";
import { listStoredSiteUpdates } from "./site-updates-store";

export function formatUpdateDate(isoDate: string): string {
  return new Date(`${isoDate}T12:00:00`).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export async function listAllSiteUpdates(): Promise<SiteUpdate[]> {
  const storedUpdates = await listStoredSiteUpdates();
  const seedUpdates = SITE_UPDATES.map((update) => ({
    ...update,
    source: update.source ?? ("seed" as const),
  }));

  return [...storedUpdates, ...seedUpdates].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );
}

export async function listRecentSiteUpdates(limit = 3): Promise<SiteUpdate[]> {
  const updates = await listAllSiteUpdates();
  return updates.slice(0, limit);
}

import type { SiteUpdate } from "./site-updates";
import { SITE_UPDATES } from "./site-updates";
import { listStoredSiteUpdates } from "./site-updates-store";

export { formatUpdateDate } from "./site-updates";

export async function listAllSiteUpdates(): Promise<SiteUpdate[]> {
  const stored = await listStoredSiteUpdates();
  const seed = SITE_UPDATES.map((update) => ({
    ...update,
    source: update.source ?? ("seed" as const),
  }));

  return [...stored, ...seed].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );
}

export async function listRecentSiteUpdates(limit = 3): Promise<SiteUpdate[]> {
  const updates = await listAllSiteUpdates();
  return updates.slice(0, limit);
}

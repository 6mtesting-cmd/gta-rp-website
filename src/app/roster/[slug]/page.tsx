import { redirect } from "next/navigation";

// Rosters are shown on a single tabbed /roster page now; deep links to a
// specific roster redirect to the matching tab.
export default async function RosterSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  redirect(`/roster?tab=${encodeURIComponent(slug)}`);
}

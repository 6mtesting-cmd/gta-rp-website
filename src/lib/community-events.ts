import { listCommunityEvents } from "./community-events-store";

export type CommunityEvent = {
  id?: number;
  slug: string;
  title: string;
  date: string;
  time?: string;
  description: string;
  location?: string;
  href?: string;
};

export function isUpcomingEvent(event: CommunityEvent, now = new Date()): boolean {
  const eventDate = new Date(`${event.date}T23:59:59`);
  return eventDate.getTime() >= now.getTime();
}

export function formatEventDate(isoDate: string): string {
  return new Date(`${isoDate}T12:00:00`).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export async function listUpcomingEvents(limit?: number): Promise<CommunityEvent[]> {
  const now = new Date();
  const upcoming = (await listCommunityEvents())
    .filter((event) => isUpcomingEvent(event, now))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  return limit ? upcoming.slice(0, limit) : upcoming;
}

export async function listPastEvents(): Promise<CommunityEvent[]> {
  const now = new Date();
  return (await listCommunityEvents())
    .filter((event) => !isUpcomingEvent(event, now))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

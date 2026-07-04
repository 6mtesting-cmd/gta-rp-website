export type CommunityEvent = {
  slug: string;
  title: string;
  date: string;
  time?: string;
  description: string;
  location?: string;
  href?: string;
};

export const COMMUNITY_EVENTS: CommunityEvent[] = [
  {
    slug: "community-town-hall",
    title: "Community town hall",
    date: "2026-07-12",
    time: "7:00 PM ET",
    description:
      "Meet the leadership team, ask questions about launch plans, and hear what's coming next for Leonida State.",
    location: "Discord voice stage",
    href: "https://discord.gg/aXPGadWAe4",
  },
  {
    slug: "police-department-intro",
    title: "Police department intro session",
    date: "2026-07-19",
    time: "8:00 PM ET",
    description:
      "Learn how the department is structured, what training looks like, and how to get involved in law enforcement RP.",
    location: "Discord",
  },
  {
    slug: "rules-and-expectations-qna",
    title: "Rules & expectations Q&A",
    date: "2026-06-28",
    time: "6:30 PM ET",
    description:
      "A walkthrough of our official roleplay rules with time for questions from new and returning members.",
    location: "Discord",
  },
];

export function isUpcomingEvent(event: CommunityEvent, now = new Date()): boolean {
  const eventDate = new Date(`${event.date}T23:59:59`);
  return eventDate.getTime() >= now.getTime();
}

export function listUpcomingEvents(limit = 2): CommunityEvent[] {
  const now = new Date();
  return COMMUNITY_EVENTS.filter((event) => isUpcomingEvent(event, now))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, limit);
}

export function listPastEvents(): CommunityEvent[] {
  const now = new Date();
  return COMMUNITY_EVENTS.filter((event) => !isUpcomingEvent(event, now)).sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );
}

export function formatEventDate(isoDate: string): string {
  return new Date(`${isoDate}T12:00:00`).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

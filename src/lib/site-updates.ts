export type SiteUpdateSource = "seed" | "deploy" | "manual";

export type SiteUpdate = {
  slug: string;
  title: string;
  date: string;
  summary: string;
  body: string[];
  source?: SiteUpdateSource;
  id?: number;
};

export function formatUpdateDate(isoDate: string): string {
  return new Date(`${isoDate}T12:00:00`).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export const SITE_UPDATES: SiteUpdate[] = [
  {
    slug: "welcome-to-the-community",
    title: "Welcome to the community",
    date: "2025-06-01",
    summary:
      "We're building Leonida State from the ground up — join Discord and get involved early.",
    body: [
      "We're a group of roleplayers building Leonida State with a focus on immersive, story-driven play. Whether you're interested in civilian life, law enforcement, or something in between, there's room to build your story here.",
      "Right now we're in pre-launch: growing our Discord, building our staff team, and shaping the server before release. This site is your hub for applications, member profiles, rosters, and news as we get closer to launch.",
      "Start by joining our Discord, reading the official rules, and setting up your profile on the site once you've signed in.",
    ],
  },
  {
    slug: "what-were-building",
    title: "What we're building",
    date: "2025-06-15",
    summary:
      "Structured departments, clear rules, and a staff team focused on fair, consistent roleplay.",
    body: [
      "We're putting structure in place early so the server launches strong. That includes department rosters, a staff review process for applications, and official roleplay rules everyone can read before they ever connect.",
      "Police roleplay is a major focus — patrols, training, rank progression, and serious law enforcement stories. Other departments and civilian opportunities will expand as the community grows.",
      "More details on launch timing and whitelist access will be posted here as we finalize plans. Check back for updates.",
    ],
  },
  {
    slug: "how-to-get-involved",
    title: "How to get involved",
    date: "2025-06-21",
    summary:
      "Join Discord, review the rules, sign in with your account, and explore what's open on the site.",
    body: [
      "The fastest way to get started is joining our Discord server — that's where announcements, support, and day-to-day community conversation happen.",
      "Read through our official roleplay rules on this site so you know what we expect before launch. When applications are open, you'll find them under Apply on the navigation bar.",
      "Sign in with Discord to create your member profile, appear in the member directory, and track any applications you submit. We'll post major milestones here as we move toward launch.",
    ],
  },
];

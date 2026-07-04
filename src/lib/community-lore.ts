export type LoreSection = {
  title: string;
  paragraphs: string[];
  links?: { href: string; label: string }[];
};

export const LORE_SECTIONS: LoreSection[] = [
  {
    title: "Welcome to Leonida State",
    paragraphs: [
      "Leonida State is a serious roleplay community built around immersive stories, consistent rules, and characters who feel real. We're in pre-launch — shaping departments, growing our Discord, and building the foundation before anyone connects in-game.",
      "The tone is grounded and character-driven. We want memorable scenes, long-running arcs, and players who respect the world and each other.",
    ],
  },
  {
    title: "The setting",
    paragraphs: [
      "Our stories unfold in a living city with room for civilian life, organized crime, businesses, and structured public service. Departments are being built with clear expectations, training paths, and leadership that cares about fair, consistent RP.",
      "Whether you're here to run a business, build a faction, patrol the streets, or simply live a quiet civilian life, there's space to grow your character over time.",
    ],
  },
  {
    title: "Departments & opportunities",
    paragraphs: [
      "Law enforcement is a major focus early on — patrols, training, rank progression, and serious law enforcement stories for players who want to protect the city.",
      "Other departments and civilian opportunities will expand as the community grows. Check the rosters to see who's already building the foundation.",
    ],
    links: [{ href: "/roster?tab=police", label: "View police roster" }],
  },
  {
    title: "Stories we encourage",
    paragraphs: [
      "Character-driven civilian RP — relationships, jobs, everyday life, and the small moments that make a city feel alive.",
      "Structured public service — departments with training, accountability, and long-term progression.",
      "Organized criminal RP — when it's built on story, consequence, and respect for the rules.",
      "Faction and business RP — groups that add texture to the city without overshadowing everyone else.",
    ],
  },
  {
    title: "Before you join in-game",
    paragraphs: [
      "Start on Discord, read the official rules, and sign in on this site to set up your profile. Applications open under Apply when we're ready for new roles.",
      "We'll post major milestones on Updates as we move closer to launch.",
    ],
    links: [
      { href: "/rules", label: "Read the rules" },
      { href: "/events", label: "Upcoming events" },
      { href: "/updates", label: "Community updates" },
    ],
  },
];

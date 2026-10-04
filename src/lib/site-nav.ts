export type SiteNavLink = {
  href: string;
  label: string;
  description?: string;
};

export type SiteNavGroup = {
  label: string;
  items: SiteNavLink[];
};

export type SiteNavEntry = SiteNavLink | SiteNavGroup;

export function isSiteNavGroup(entry: SiteNavEntry): entry is SiteNavGroup {
  return "items" in entry;
}

type MainNavOptions = {
  includeCourtRecords?: boolean;
};

// Add or reorder links here — groups become header dropdowns on desktop.
export function getMainNavEntries(
  options: MainNavOptions = {},
): SiteNavEntry[] {
  return [
    {
      label: "Community",
      items: [
        { href: "/members", label: "Citizens" },
        { href: "/events", label: "Events" },
        { href: "/gallery", label: "Gallery" },
        { href: "/lore", label: "World" },
      ],
    },
    {
      label: "City",
      items: [
        { href: "/listings/real-estate", label: "Real estate" },
        { href: "/listings/businesses", label: "Businesses" },
        { href: "/listings", label: "All listings" },
      ],
    },
    {
      label: "Server",
      items: [
        { href: "/rules", label: "Rules" },
        { href: "/updates", label: "Updates" },
        { href: "/faq", label: "FAQ" },
        { href: "/about", label: "About" },
        { href: "/contact", label: "Contact" },
      ],
    },
    {
      label: "Rosters",
      items: [
        { href: "/roster?tab=staff", label: "Staff roster" },
        { href: "/roster?tab=police", label: "Police roster" },
        { href: "/roster", label: "All rosters" },
      ],
    },
    { href: "/applications", label: "Apply" },
    ...(options.includeCourtRecords
      ? [{ href: "/court/records", label: "Records" }]
      : []),
  ];
}

export function isNavLinkActive(
  pathname: string,
  searchParams: Pick<URLSearchParams, "get"> | null,
  href: string,
): boolean {
  const url = new URL(href, "http://local");
  const path = url.pathname;
  const tab = url.searchParams.get("tab");

  if (path === "/listings") {
    return pathname === "/listings";
  }

  if (path === "/roster") {
    if (!pathname.startsWith("/roster")) return false;
    if (tab) return searchParams?.get("tab") === tab;
    return pathname === "/roster" && !searchParams?.get("tab");
  }

  if (pathname === path) return true;
  return pathname.startsWith(`${path}/`);
}

export function isNavGroupActive(
  pathname: string,
  searchParams: Pick<URLSearchParams, "get"> | null,
  group: SiteNavGroup,
): boolean {
  return group.items.some((item) =>
    isNavLinkActive(pathname, searchParams, item.href),
  );
}

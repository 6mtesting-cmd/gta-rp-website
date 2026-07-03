import Link from "next/link";

import { SiteHeaderNav } from "@/components/SiteHeaderNav";
import { SitePhaseBadge, SitePhaseBanner } from "@/components/SitePhaseNotice";
import { isCourtDevEnabled } from "@/lib/court-dev-guard";
import { getLogoInitials, siteConfig } from "@/lib/site-config";

type HeaderProps = {
  siteName: string;
  discordInvite?: string;
};

export function Header({ siteName, discordInvite = siteConfig.discordInvite }: HeaderProps) {
  const logoInitials = getLogoInitials(siteName);
  const showNameBesideLogo =
    siteName.trim().toUpperCase() !== logoInitials;

  const navLinks = [
    { href: "/roster", label: "Rosters" },
    { href: "/members", label: "Members" },
    { href: "/applications", label: "Apply" },
    ...(isCourtDevEnabled()
      ? [{ href: "/court/records", label: "Records" }]
      : []),
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
      <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4">
        <Link href="/" className="group flex min-w-0 items-center gap-2.5 sm:gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-fuchsia-600 text-sm font-bold text-white shadow-lg shadow-violet-900/40">
            {logoInitials}
          </span>
          <span className="flex min-w-0 items-center gap-2">
            {showNameBesideLogo ? (
              <span className="hidden truncate text-lg font-semibold tracking-tight text-white group-hover:text-violet-200 sm:inline">
                {siteName}
              </span>
            ) : null}
            <SitePhaseBadge />
          </span>
        </Link>

        <SiteHeaderNav
          links={navLinks}
          discordInvite={discordInvite}
        />
      </div>
      <SitePhaseBanner />
    </header>
  );
}

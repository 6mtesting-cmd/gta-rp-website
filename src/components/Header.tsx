import Link from "next/link";

import { SiteHeaderNav } from "@/components/SiteHeaderNav";
import { SiteLogo } from "@/components/SiteLogo";
import { SitePhaseBadge, SitePhaseBanner } from "@/components/SitePhaseNotice";
import { isCourtDevEnabled } from "@/lib/court-dev-guard";
import { siteConfig } from "@/lib/site-config";

type HeaderProps = {
  siteName: string;
  discordInvite?: string;
};

export function Header({ siteName, discordInvite = siteConfig.discordInvite }: HeaderProps) {
  const navLinks = [
    { href: "/rules", label: "Rules" },
    { href: "/updates", label: "Updates" },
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
          <SiteLogo siteName={siteName} priority />
          <SitePhaseBadge />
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

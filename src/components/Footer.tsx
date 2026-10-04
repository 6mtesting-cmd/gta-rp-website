import Link from "next/link";

import { siteConfig } from "@/lib/site-config";

const footerLinks = [
  { href: "/about", label: "About" },
  { href: "/lore", label: "World" },
  { href: "/rules", label: "Rules" },
  { href: "/updates", label: "Updates" },
  { href: "/events", label: "Events" },
  { href: "/gallery", label: "Gallery" },
  { href: "/listings", label: "Listings" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
  { href: "/terms", label: "Terms" },
  { href: "/privacy", label: "Privacy" },
];

type FooterProps = {
  siteName: string;
  discordInvite?: string;
};

export function Footer({
  siteName,
  discordInvite = siteConfig.discordInvite,
}: FooterProps) {
  return (
    <footer className="mt-auto border-t border-border bg-background">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-zinc-500 sm:flex-row sm:px-6">
        <p>&copy; {new Date().getFullYear()} {siteName}. All rights reserved.</p>
        <nav className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          {footerLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="transition hover:text-violet-300"
            >
              {link.label}
            </Link>
          ))}
          <a
            href={discordInvite}
            target="_blank"
            rel="noopener noreferrer"
            className="transition hover:text-violet-300"
          >
            Join our Discord
          </a>
        </nav>
      </div>
    </footer>
  );
}

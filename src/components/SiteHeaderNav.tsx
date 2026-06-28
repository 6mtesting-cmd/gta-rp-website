"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { AuthNav } from "@/components/AuthNav";
import { AuthNavMobileDrawerLinks } from "@/components/AuthNavMobileDrawerLinks";
import { cn } from "@/lib/cn";

type NavLink = {
  href: string;
  label: string;
};

type SiteHeaderNavProps = {
  links: NavLink[];
  discordInvite: string;
};

function navLinkClassName(active: boolean) {
  return cn(
    "block rounded-lg px-3 py-2.5 text-sm font-medium transition",
    active
      ? "bg-white/10 text-white"
      : "text-zinc-300 hover:bg-white/5 hover:text-white",
  );
}

export function SiteHeaderNav({ links, discordInvite }: SiteHeaderNavProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <>
      <nav className="hidden items-center gap-2 md:flex md:gap-4" aria-label="Main">
        {links.map((link) => {
          const active =
            pathname === link.href || pathname.startsWith(`${link.href}/`);
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={navLinkClassName(active)}
            >
              {link.label}
            </Link>
          );
        })}
        <a
          href={discordInvite}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg bg-[#5865F2] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#4752c4]"
        >
          Discord
        </a>
        <AuthNav />
      </nav>

      <div className="flex items-center gap-2 md:hidden">
        <AuthNav />
        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border text-zinc-300 transition hover:border-white/25 hover:bg-white/5 hover:text-white"
          aria-expanded={open}
          aria-controls="mobile-site-nav"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((current) => !current)}
        >
          {open ? (
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          ) : (
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          )}
        </button>
      </div>

      {open ? (
        <nav
          id="mobile-site-nav"
          aria-label="Main"
          className="absolute inset-x-0 top-full z-50 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-border bg-background px-4 py-4 shadow-xl shadow-black/40 md:hidden"
        >
          <ul className="space-y-1">
            {links.map((link) => {
              const active =
                pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={navLinkClassName(active)}
                    onClick={() => setOpen(false)}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
            <li>
              <a
                href={discordInvite}
                target="_blank"
                rel="noopener noreferrer"
                className="block rounded-lg bg-[#5865F2] px-3 py-2.5 text-center text-sm font-medium text-white transition hover:bg-[#4752c4]"
                onClick={() => setOpen(false)}
              >
                Join Discord
              </a>
            </li>
            <AuthNavMobileDrawerLinks onNavigate={() => setOpen(false)} />
          </ul>
        </nav>
      ) : null}
    </>
  );
}

"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";

import { AuthNav } from "@/components/AuthNav";
import { AuthNavMobileDrawerLinks } from "@/components/AuthNavMobileDrawerLinks";
import { cn } from "@/lib/cn";
import {
  isNavGroupActive,
  isNavLinkActive,
  isSiteNavGroup,
  type SiteNavEntry,
  type SiteNavGroup,
  type SiteNavLink,
} from "@/lib/site-nav";

type SiteHeaderNavProps = {
  entries: SiteNavEntry[];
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

function NavDropdown({
  group,
  pathname,
  searchParams,
}: {
  group: SiteNavGroup;
  pathname: string;
  searchParams: Pick<URLSearchParams, "get"> | null;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const active = isNavGroupActive(pathname, searchParams, group);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        className={cn(
          "inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium transition",
          active
            ? "bg-white/10 text-white"
            : "text-zinc-300 hover:bg-white/5 hover:text-white",
        )}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((current) => !current)}
      >
        {group.label}
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className={cn("h-4 w-4 transition", open && "rotate-180")}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <path d="M5 7.5l5 5 5-5" />
        </svg>
      </button>

      {open ? (
        <div className="absolute left-0 top-full z-50 min-w-[12rem] pt-2">
          <div className="rounded-xl border border-border bg-background py-1 shadow-xl shadow-black/40">
            {group.items.map((item) => {
              const itemActive = isNavLinkActive(
                pathname,
                searchParams,
                item.href,
              );
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={itemActive ? "page" : undefined}
                  className={cn(
                    "block px-4 py-2.5 text-sm transition",
                    itemActive
                      ? "bg-white/10 text-white"
                      : "text-zinc-300 hover:bg-white/5 hover:text-white",
                  )}
                  onClick={() => setOpen(false)}
                >
                  <span className="font-medium">{item.label}</span>
                  {item.description ? (
                    <span className="mt-0.5 block text-xs text-zinc-500">
                      {item.description}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function DesktopNavLink({
  link,
  pathname,
  searchParams,
}: {
  link: SiteNavLink;
  pathname: string;
  searchParams: Pick<URLSearchParams, "get"> | null;
}) {
  const active = isNavLinkActive(pathname, searchParams, link.href);

  return (
    <Link
      href={link.href}
      aria-current={active ? "page" : undefined}
      className={navLinkClassName(active)}
    >
      {link.label}
    </Link>
  );
}

function renderDesktopEntry(
  entry: SiteNavEntry,
  pathname: string,
  searchParams: Pick<URLSearchParams, "get"> | null,
) {
  if (isSiteNavGroup(entry)) {
    return (
      <NavDropdown
        key={entry.label}
        group={entry}
        pathname={pathname}
        searchParams={searchParams}
      />
    );
  }

  return (
    <DesktopNavLink
      key={entry.href}
      link={entry}
      pathname={pathname}
      searchParams={searchParams}
    />
  );
}

function MobileNavSection({
  entry,
  pathname,
  searchParams,
  onNavigate,
}: {
  entry: SiteNavEntry;
  pathname: string;
  searchParams: Pick<URLSearchParams, "get"> | null;
  onNavigate: () => void;
}) {
  if (isSiteNavGroup(entry)) {
    return (
      <li key={entry.label}>
        <p className="px-3 pb-1 pt-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
          {entry.label}
        </p>
        <ul className="space-y-1">
          {entry.items.map((item) => {
            const active = isNavLinkActive(pathname, searchParams, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={navLinkClassName(active)}
                  onClick={onNavigate}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </li>
    );
  }

  const active = isNavLinkActive(pathname, searchParams, entry.href);
  return (
    <li key={entry.href}>
      <Link
        href={entry.href}
        aria-current={active ? "page" : undefined}
        className={navLinkClassName(active)}
        onClick={onNavigate}
      >
        {entry.label}
      </Link>
    </li>
  );
}

type SiteHeaderNavShellProps = SiteHeaderNavProps & {
  pathname: string;
  searchParams: Pick<URLSearchParams, "get"> | null;
};

function SiteHeaderNavShell({
  entries,
  discordInvite,
  pathname,
  searchParams,
}: SiteHeaderNavShellProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname, searchParams]);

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
      <nav className="hidden items-center gap-1 md:flex lg:gap-2" aria-label="Main">
        {entries.map((entry) =>
          renderDesktopEntry(entry, pathname, searchParams),
        )}
        <a
          href={discordInvite}
          target="_blank"
          rel="noopener noreferrer"
          className="ml-1 rounded-lg bg-[#5865F2] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#4752c4]"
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
            {entries.map((entry) => (
              <MobileNavSection
                key={isSiteNavGroup(entry) ? entry.label : entry.href}
                entry={entry}
                pathname={pathname}
                searchParams={searchParams}
                onNavigate={() => setOpen(false)}
              />
            ))}
            <li>
              <a
                href={discordInvite}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 block rounded-lg bg-[#5865F2] px-3 py-2.5 text-center text-sm font-medium text-white transition hover:bg-[#4752c4]"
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

function SiteHeaderNavWithSearchParams(props: SiteHeaderNavProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  return (
    <SiteHeaderNavShell
      {...props}
      pathname={pathname}
      searchParams={searchParams}
    />
  );
}

function SiteHeaderNavFallback(props: SiteHeaderNavProps) {
  const pathname = usePathname();

  return (
    <SiteHeaderNavShell
      {...props}
      pathname={pathname}
      searchParams={null}
    />
  );
}

export function SiteHeaderNav(props: SiteHeaderNavProps) {
  return (
    <Suspense fallback={<SiteHeaderNavFallback {...props} />}>
      <SiteHeaderNavWithSearchParams {...props} />
    </Suspense>
  );
}

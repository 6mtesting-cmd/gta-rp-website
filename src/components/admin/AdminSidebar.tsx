"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/cn";

type AdminSidebarLink = {
  href: string;
  label: string;
};

type AdminSidebarProps = {
  links: AdminSidebarLink[];
};

function isActive(pathname: string, href: string): boolean {
  if (pathname === href) return true;
  // Treat nested routes as active (e.g. /admin/applications/new), but never let
  // a root like "/admin" claim every sibling under it.
  return pathname.startsWith(`${href}/`);
}

export function AdminSidebar({ links }: AdminSidebarProps) {
  const pathname = usePathname();

  if (links.length === 0) {
    return null;
  }

  return (
    <nav
      aria-label="Section navigation"
      className="md:w-56 md:shrink-0"
    >
      <ul
        className={cn(
          // Small screens: horizontal scrollable row of pills.
          "-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1",
          // md+: vertical stacked column.
          "md:mx-0 md:flex-col md:gap-1 md:overflow-visible md:px-0 md:pb-0",
        )}
      >
        {links.map((link) => {
          const active = isActive(pathname, link.href);
          return (
            <li key={link.href} className="shrink-0 md:shrink">
              <Link
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "block whitespace-nowrap rounded-2xl border px-3.5 py-2 text-sm font-medium transition md:whitespace-normal",
                  active
                    ? "border-violet-500/60 bg-violet-500/10 text-violet-200"
                    : "border-transparent text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100",
                )}
              >
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

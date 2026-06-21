"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/cn";

type CourtSidebarProps = {
  canReview: boolean;
  canManage: boolean;
};

const BASE_LINKS = [
  { href: "/court/records", label: "Public records" },
  { href: "/court/my-records", label: "My records" },
];

export function CourtSidebar({ canReview, canManage }: CourtSidebarProps) {
  const pathname = usePathname();
  const links = [
    ...BASE_LINKS,
    ...(canReview ? [{ href: "/court/review", label: "Review appeals" }] : []),
    ...(canManage ? [{ href: "/court/import", label: "Import record" }] : []),
  ];

  return (
    <aside className="md:w-60 md:shrink-0">
      <p className="mb-3 text-xs font-medium uppercase tracking-wider text-violet-400">
        Court system
      </p>
      <nav className="flex flex-row flex-wrap gap-2 md:flex-col">
        {links.map((link) => {
          const active =
            pathname === link.href || pathname.startsWith(`${link.href}/`);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "rounded-xl border px-3 py-2 text-sm font-medium transition",
                active
                  ? "border-violet-500/40 bg-violet-500/15 text-violet-200"
                  : "border-border bg-surface text-zinc-400 hover:border-white/20 hover:text-white",
              )}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

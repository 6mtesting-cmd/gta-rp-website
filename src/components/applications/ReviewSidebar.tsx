"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import { cn } from "@/lib/cn";

type TypeLink = { slug: string; name: string };

function DashboardIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="7" height="9" rx="1" />
      <rect x="14" y="3" width="7" height="5" rx="1" />
      <rect x="14" y="12" width="7" height="9" rx="1" />
      <rect x="3" y="16" width="7" height="5" rx="1" />
    </svg>
  );
}

function GearIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </svg>
  );
}

function DocIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M14 3v4a1 1 0 0 0 1 1h4" />
      <path d="M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2Z" />
      <path d="M9 13h6M9 17h6" />
    </svg>
  );
}

function itemClasses(active: boolean): string {
  return cn(
    "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition",
    active
      ? "bg-violet-600 text-white"
      : "text-zinc-300 hover:bg-white/5 hover:text-white",
  );
}

export function ReviewSidebar({
  types,
  canManage = false,
}: {
  types: TypeLink[];
  canManage?: boolean;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeType = searchParams.get("type");
  const onManage = pathname.startsWith("/reviewboard/manage");
  const onDashboard = pathname === "/reviewboard" && !activeType;

  return (
    <aside className="md:w-60 md:shrink-0">
      <div className="rounded-2xl border border-border bg-surface p-3">
        <p className="px-2 pb-1 pt-1 text-sm font-semibold text-white">
          App Panel
        </p>
        <Link
          href="/"
          className="flex items-center gap-1.5 px-2 pb-2 text-xs text-zinc-500 transition hover:text-zinc-300"
        >
          <span aria-hidden>‹</span> Back to Site
        </Link>

        <nav className="space-y-1">
          <Link href="/reviewboard" className={itemClasses(onDashboard)}>
            <DashboardIcon className="h-4 w-4" />
            Dashboard
          </Link>
          {canManage ? (
            <Link href="/reviewboard/manage" className={itemClasses(onManage)}>
              <GearIcon className="h-4 w-4" />
              Manage Applications
            </Link>
          ) : null}
        </nav>

        {types.length > 0 ? (
          <>
            <p className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              Applications
            </p>
            <nav className="space-y-1">
              {types.map((type) => (
                <Link
                  key={type.slug}
                  href={`/reviewboard?type=${encodeURIComponent(type.slug)}`}
                  className={itemClasses(activeType === type.slug)}
                >
                  <DocIcon className="h-4 w-4" />
                  <span className="truncate">{type.name}</span>
                </Link>
              ))}
            </nav>
          </>
        ) : null}
      </div>
    </aside>
  );
}

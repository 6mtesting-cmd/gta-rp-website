import Link from "next/link";
import { AuthNav } from "@/components/AuthNav";
import { isCourtDevEnabled } from "@/lib/court-dev-guard";
import { siteConfig } from "@/lib/site-config";

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <Link href="/" className="group flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-fuchsia-600 text-sm font-bold text-white shadow-lg shadow-violet-900/40">
            {siteConfig.name.slice(0, 2).toUpperCase()}
          </span>
          <span className="text-lg font-semibold tracking-tight text-white group-hover:text-violet-200">
            {siteConfig.name}
          </span>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-4">
          <Link
            href="/roster"
            className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-300 transition hover:bg-white/5 hover:text-white"
          >
            Rosters
          </Link>
          <Link
            href="/members"
            className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-300 transition hover:bg-white/5 hover:text-white"
          >
            Members
          </Link>
          <Link
            href="/applications"
            className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-300 transition hover:bg-white/5 hover:text-white"
          >
            Apply
          </Link>
          {isCourtDevEnabled() ? (
            <Link
              href="/court/records"
              className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-300 transition hover:bg-white/5 hover:text-white"
            >
              Records
            </Link>
          ) : null}
          {siteConfig.cadUrl ? (
            <a
              href={siteConfig.cadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-300 transition hover:bg-white/5 hover:text-white"
            >
              CAD
            </a>
          ) : null}
          <a
            href={siteConfig.discordInvite}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg bg-[#5865F2] px-3 py-2 text-sm font-medium text-white transition hover:bg-[#4752c4] sm:px-4"
          >
            Discord
          </a>
          <AuthNav />
        </nav>
      </div>
    </header>
  );
}

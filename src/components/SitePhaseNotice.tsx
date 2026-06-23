import { siteConfig } from "@/lib/site-config";

export function SitePhaseBadge() {
  const notice = siteConfig.phaseNotice;
  if (!notice) return null;

  return (
    <span className="inline-flex shrink-0 rounded-full border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-violet-300">
      {notice.label}
    </span>
  );
}

export function SitePhaseBanner() {
  const notice = siteConfig.phaseNotice;
  if (!notice) return null;

  return (
    <div className="border-t border-violet-500/15 bg-gradient-to-r from-violet-600/10 via-fuchsia-600/[0.07] to-violet-600/10">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-2 gap-y-1 px-4 py-2 text-center text-xs leading-relaxed text-zinc-400 sm:text-sm">
        <span className="font-semibold uppercase tracking-wider text-fuchsia-300">
          {notice.label}
        </span>
        <span className="hidden text-violet-500/50 sm:inline" aria-hidden>
          ·
        </span>
        <span>{notice.message}</span>
      </div>
    </div>
  );
}

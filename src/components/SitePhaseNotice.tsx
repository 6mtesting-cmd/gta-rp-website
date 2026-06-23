import { siteConfig } from "@/lib/site-config";

export function SitePhaseBadge() {
  const notice = siteConfig.phaseNotice;
  if (!notice) return null;

  return (
    <span className="inline-flex shrink-0 rounded-full border border-amber-400/35 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-200">
      {notice.label}
    </span>
  );
}

export function SitePhaseBanner() {
  const notice = siteConfig.phaseNotice;
  if (!notice) return null;

  return (
    <div className="border-t border-amber-500/15 bg-amber-500/[0.07]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-2 gap-y-1 px-4 py-2 text-center text-xs leading-relaxed text-amber-100/90 sm:text-sm">
        <span className="font-semibold uppercase tracking-wider text-amber-300">
          {notice.label}
        </span>
        <span className="hidden text-amber-500/60 sm:inline" aria-hidden>
          ·
        </span>
        <span>{notice.message}</span>
      </div>
    </div>
  );
}

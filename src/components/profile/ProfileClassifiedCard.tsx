import { cn } from "@/lib/cn";

type ProfileClassifiedCardProps = {
  className?: string;
  compact?: boolean;
};

export function ProfileClassifiedCard({
  className,
  compact = false,
}: ProfileClassifiedCardProps) {
  if (compact) {
    return (
      <div
        className={cn(
          "inline-flex shrink-0 items-center gap-2 rounded-lg border border-zinc-700/50 bg-gradient-to-r from-black/90 to-zinc-900/90 px-2 py-1",
          className,
        )}
        title="Designation: [REDACTED] · Compartment: [ CLASSIFIED ]"
      >
        <span
          aria-hidden
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-zinc-700 bg-black font-mono text-[8px] font-bold text-zinc-600"
        >
          ██
        </span>
        <span className="inline-block h-1.5 w-4 rounded-sm bg-black" aria-hidden />
        <span className="whitespace-nowrap font-mono text-[9px] font-semibold uppercase tracking-[0.15em] text-zinc-500">
          Redacted
        </span>
        <span className="inline-block h-1.5 w-4 rounded-sm bg-black" aria-hidden />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-xl border border-zinc-700/50 bg-gradient-to-r from-black/80 to-zinc-900/80 px-3 py-2.5",
        className,
      )}
    >
      <span
        aria-hidden
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-700 bg-black font-mono text-[10px] font-bold tracking-tighter text-zinc-600"
      >
        ██
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className="inline-block h-2 w-10 rounded-sm bg-black"
            aria-hidden
          />
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-500">
            Redacted
          </span>
          <span
            className="inline-block h-2 w-10 rounded-sm bg-black"
            aria-hidden
          />
        </div>
        <p className="mt-1 font-mono text-[9px] uppercase tracking-wider text-zinc-600">
          Designation: ████████████
        </p>
        <p className="mt-0.5 text-[10px] text-zinc-600">
          Compartment: [ CLASSIFIED ]
        </p>
      </div>
    </div>
  );
}

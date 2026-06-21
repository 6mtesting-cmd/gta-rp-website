import { cn } from "@/lib/cn";

type ProfileClassifiedCardProps = {
  className?: string;
};

export function ProfileClassifiedCard({ className }: ProfileClassifiedCardProps) {
  return (
    <div
      className={cn(
        "flex w-full min-w-[11rem] max-w-[13rem] items-center gap-3 rounded-xl border border-zinc-700/50 bg-gradient-to-r from-black/80 to-zinc-900/80 px-3 py-2.5 sm:w-[13rem]",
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

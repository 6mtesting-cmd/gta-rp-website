import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

type ProfileClassifiedCardProps = {
  className?: string;
  compact?: boolean;
};

const DESIGNATION_BARS = 11;

function ClassificationBanner({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "border-b border-red-900/60 bg-red-950/50 text-center font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-red-400",
        className,
      )}
    >
      Top Secret · SCI · NOFORN
    </div>
  );
}

function RedactedPhoto({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative shrink-0 overflow-hidden rounded-sm border border-zinc-600 bg-zinc-900",
        className,
      )}
      style={{
        backgroundImage:
          "repeating-linear-gradient(45deg, #27272a 0, #27272a 2px, #18181b 2px, #18181b 4px)",
      }}
    >
      <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 bg-black" />
    </span>
  );
}

function RedactionBar({
  width,
  className,
}: {
  width: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn("inline-block h-1 bg-black", className)}
      style={{ width }}
    />
  );
}

function DesignationBars({ count, className }: { count: number; className?: string }) {
  return (
    <div className={cn("flex gap-0.5", className)} aria-hidden>
      {Array.from({ length: count }).map((_, index) => (
        <span
          key={index}
          className="inline-block h-full w-0.5 rounded-full bg-zinc-500"
        />
      ))}
    </div>
  );
}

function DocumentField({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      <span className="shrink-0 font-mono text-[10px] font-medium uppercase tracking-wide text-zinc-400">
        {label}
      </span>
      {children}
    </div>
  );
}

function ClassifiedDocumentCard({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-md border border-zinc-600/70 bg-zinc-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]",
        compact ? "max-w-[15rem]" : "max-w-sm",
        className,
      )}
      title="TOP SECRET // SCI // NOFORN · UNAUTHORIZED DISCLOSURE PROHIBITED"
    >
      <ClassificationBanner className={compact ? "px-2 py-1" : "px-3 py-1.5"} />

      <div
        className={cn(
          "flex items-stretch gap-2.5",
          compact ? "px-2.5 py-2" : "gap-3 px-3 py-3",
        )}
      >
        <RedactedPhoto className={compact ? "h-10 w-10" : "h-12 w-12"} />

        <div className="min-w-0 flex flex-1 flex-col justify-center gap-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-1">
              <RedactionBar width={compact ? "2rem" : "2.75rem"} />
              <RedactionBar width={compact ? "1rem" : "1.25rem"} />
            </div>
            <span className="shrink-0 font-mono text-[11px] font-bold uppercase tracking-wide text-white">
              Redacted
            </span>
          </div>

          <DocumentField label="Subj:">
            <DesignationBars
              count={DESIGNATION_BARS}
              className={compact ? "h-2" : "h-2.5"}
            />
          </DocumentField>

          <DocumentField label="Cmprt:">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wide text-amber-400">
              SCI-Gamma
            </span>
          </DocumentField>

          {!compact ? (
            <DocumentField label="Doc:">
              <span className="inline-flex items-center gap-1" aria-hidden>
                <span className="font-mono text-[10px] text-zinc-400">TS-</span>
                <RedactionBar width="3rem" />
              </span>
            </DocumentField>
          ) : null}
        </div>
      </div>

      <p
        className={cn(
          "border-t border-zinc-800 bg-black/30 text-center font-mono text-[9px] uppercase tracking-wide text-zinc-500",
          compact ? "px-2 py-1" : "px-3 py-1.5 text-[10px]",
        )}
      >
        Unauthorized disclosure prohibited
      </p>
    </div>
  );
}

export function ProfileClassifiedCard({
  className,
  compact = false,
}: ProfileClassifiedCardProps) {
  return (
    <ClassifiedDocumentCard
      compact={compact}
      className={cn(compact && "inline-flex shrink-0 flex-col", className)}
    />
  );
}

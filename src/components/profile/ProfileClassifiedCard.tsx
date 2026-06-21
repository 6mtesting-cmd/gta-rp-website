import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

type ProfileClassifiedCardProps = {
  className?: string;
  compact?: boolean;
};

const DESIGNATION_BARS = 13;

function ClassificationBanner({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "border-b border-red-950/80 bg-red-950/40 text-center font-mono font-bold uppercase tracking-[0.22em] text-red-500/90",
        className,
      )}
    >
      Top Secret · Sci · Noforn
    </div>
  );
}

function RedactedPhoto({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative shrink-0 overflow-hidden border border-zinc-700 bg-zinc-900",
        className,
      )}
      style={{
        backgroundImage:
          "repeating-linear-gradient(45deg, #18181b 0, #18181b 2px, #09090b 2px, #09090b 4px)",
      }}
    >
      <span className="absolute inset-0 bg-black/35" />
      <span className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-black" />
      <span className="absolute inset-x-0 top-1/2 h-[6px] -translate-y-1/2 bg-black/80 blur-[1px]" />
    </span>
  );
}

function RedactionBar({
  width,
  height,
  className,
}: {
  width: string;
  height: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn("inline-block bg-black", className)}
      style={{ width, height }}
    />
  );
}

function DesignationBars({ count, className }: { count: number; className?: string }) {
  return (
    <div className={cn("flex gap-px", className)} aria-hidden>
      {Array.from({ length: count }).map((_, index) => (
        <span
          key={index}
          className="inline-block h-full w-[2px] bg-zinc-700"
        />
      ))}
    </div>
  );
}

function DocumentField({
  label,
  children,
  labelClassName,
  className,
}: {
  label: string;
  children: ReactNode;
  labelClassName?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex items-baseline gap-1", className)}>
      <span
        className={cn(
          "shrink-0 font-mono uppercase text-zinc-600",
          labelClassName,
        )}
      >
        {label}
      </span>
      {children}
    </div>
  );
}

function ClassifiedDocumentCard({
  className,
  bannerClassName,
  photoClassName,
  bodyClassName,
  redactedClassName,
  labelClassName,
  fieldClassName,
  compartmentClassName,
  footerClassName,
  barPrimaryWidth,
  barSecondaryWidth,
  barHeight,
  designationBarHeight,
}: {
  className?: string;
  bannerClassName?: string;
  photoClassName?: string;
  bodyClassName?: string;
  redactedClassName?: string;
  labelClassName?: string;
  fieldClassName?: string;
  compartmentClassName?: string;
  footerClassName?: string;
  barPrimaryWidth: string;
  barSecondaryWidth: string;
  barHeight: string;
  designationBarHeight: string;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-sm border border-zinc-700/80 bg-[#0c0c0c] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] ring-1 ring-black/60",
        className,
      )}
      title="TOP SECRET // SCI // NOFORN · UNAUTHORIZED DISCLOSURE PROHIBITED"
    >
      <ClassificationBanner className={bannerClassName} />

      <div className={cn("flex items-stretch gap-2", bodyClassName)}>
        <RedactedPhoto className={photoClassName} />

        <div className="min-w-0 flex flex-1 flex-col justify-center">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-0.5">
              <RedactionBar
                width={barPrimaryWidth}
                height={barHeight}
              />
              <RedactionBar
                width={barSecondaryWidth}
                height={barHeight}
              />
            </div>
            <span
              className={cn(
                "shrink-0 font-mono font-bold uppercase tracking-[0.18em] text-zinc-200",
                redactedClassName,
              )}
            >
              Redacted
            </span>
          </div>

          <DocumentField
            label="Subj:"
            labelClassName={labelClassName}
            className={fieldClassName}
          >
            <DesignationBars
              count={DESIGNATION_BARS}
              className={designationBarHeight}
            />
          </DocumentField>

          <DocumentField
            label="Cmprt:"
            labelClassName={labelClassName}
            className={cn("mt-0.5", fieldClassName)}
          >
            <span
              className={cn(
                "font-mono uppercase tracking-wider text-amber-700/80",
                compartmentClassName,
              )}
            >
              Sci-Gamma
            </span>
          </DocumentField>

          <DocumentField
            label="Doc:"
            labelClassName={labelClassName}
            className={cn("mt-0.5", fieldClassName)}
          >
            <span className="inline-flex items-center gap-0.5" aria-hidden>
              <span className="font-mono text-zinc-600">TS-</span>
              <RedactionBar width="2.5rem" height={barHeight} />
            </span>
          </DocumentField>
        </div>
      </div>

      <p
        className={cn(
          "border-t border-zinc-800/80 bg-black/40 text-center font-mono uppercase tracking-[0.12em] text-zinc-700",
          footerClassName,
        )}
      >
        Unauthorized disclosure prohibited
      </p>

      <span
        aria-hidden
        className="pointer-events-none absolute bottom-3 right-1 rotate-[-14deg] select-none border border-red-900/40 px-1 py-0.5 font-mono font-bold uppercase tracking-widest text-red-900/25"
        style={{ fontSize: "5px" }}
      >
        Eyes Only
      </span>
    </div>
  );
}

export function ProfileClassifiedCard({
  className,
  compact = false,
}: ProfileClassifiedCardProps) {
  if (compact) {
    return (
      <ClassifiedDocumentCard
        className={cn("inline-flex shrink-0 flex-col", className)}
        bannerClassName="px-1.5 py-0.5 text-[5px]"
        bodyClassName="px-1.5 py-1"
        photoClassName="h-8 w-8 rounded-sm"
        redactedClassName="text-[7px]"
        labelClassName="text-[5px] tracking-[0.1em]"
        fieldClassName="mt-0.5"
        compartmentClassName="text-[6px]"
        footerClassName="px-1 py-0.5 text-[4px]"
        barPrimaryWidth="1.75rem"
        barSecondaryWidth="0.75rem"
        barHeight="3px"
        designationBarHeight="h-1.5"
      />
    );
  }

  return (
    <ClassifiedDocumentCard
      className={className}
      bannerClassName="px-3 py-1 text-[8px]"
      bodyClassName="gap-3 px-3 py-2.5"
      photoClassName="h-10 w-10 rounded-sm"
      redactedClassName="text-[10px]"
      labelClassName="text-[7px] tracking-[0.12em]"
      fieldClassName="mt-1"
      compartmentClassName="text-[8px]"
      footerClassName="px-2 py-1 text-[6px]"
      barPrimaryWidth="2.75rem"
      barSecondaryWidth="1.25rem"
      barHeight="4px"
      designationBarHeight="h-2.5"
    />
  );
}

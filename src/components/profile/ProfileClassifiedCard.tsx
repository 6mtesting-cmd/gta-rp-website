import type { CSSProperties } from "react";
import Image from "next/image";

import { cn } from "@/lib/cn";
import {
  isAnimatedImageUrl,
  supportsNextImageOptimization,
} from "@/lib/profile-image-display";

type ProfileClassifiedCardProps = {
  avatarSrc: string;
  avatarAlt?: string;
  className?: string;
  compact?: boolean;
};

function RedactedBlock({
  className,
  style,
}: {
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      aria-hidden
      className={cn("inline-block bg-black", className)}
      style={style}
    />
  );
}

function IdPhoto({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const useOptimizer =
    supportsNextImageOptimization(src) && !isAnimatedImageUrl(src);
  const imageClassName =
    "h-full w-full object-cover object-center grayscale-[35%] contrast-110";

  return (
    <span
      className={cn(
        "relative block shrink-0 overflow-hidden rounded-sm border border-zinc-700 bg-zinc-900",
        className,
      )}
    >
      {useOptimizer ? (
        <Image src={src} alt={alt} fill sizes="48px" className={imageClassName} />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} className={imageClassName} decoding="async" />
      )}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/25"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-black/40"
      />
    </span>
  );
}

function IdField({
  label,
  compact,
  barWidth,
}: {
  label: string;
  compact?: boolean;
  barWidth: string;
}) {
  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <span
        className={cn(
          "shrink-0 font-mono font-medium uppercase tracking-wide text-zinc-500",
          compact ? "text-[8px]" : "text-[9px]",
        )}
      >
        {label}
      </span>
      <RedactedBlock
        className={cn("h-1.5 rounded-sm", compact ? "h-1" : "h-1.5")}
        style={{ width: barWidth }}
      />
    </div>
  );
}

function ClassifiedIdCard({
  avatarSrc,
  avatarAlt,
  className,
  compact = false,
}: {
  avatarSrc: string;
  avatarAlt: string;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-lg border border-zinc-700/80 bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]",
        compact ? "w-[13.5rem]" : "max-w-xs",
        className,
      )}
      title="CLASSIFIED · ID REDACTED · UNAUTHORIZED ACCESS PROHIBITED"
    >
      <div
        className={cn(
          "flex items-center justify-between border-b border-zinc-800 bg-zinc-950/80",
          compact ? "px-2 py-1" : "px-3 py-1.5",
        )}
      >
        <span
          className={cn(
            "font-mono font-bold uppercase tracking-[0.12em] text-red-400",
            compact ? "text-[8px]" : "text-[9px]",
          )}
        >
          Classified
        </span>
        <span
          className={cn(
            "font-mono uppercase tracking-wide text-zinc-600",
            compact ? "text-[7px]" : "text-[8px]",
          )}
        >
          ID Redacted
        </span>
      </div>

      <div className={cn("flex items-stretch", compact ? "gap-2 p-2" : "gap-3 p-3")}>
        <IdPhoto
          src={avatarSrc}
          alt={avatarAlt}
          className={compact ? "h-11 w-9" : "h-14 w-11"}
        />

        <div className="flex min-w-0 flex-1 flex-col justify-center gap-1">
          <IdField label="Name" compact={compact} barWidth={compact ? "4.5rem" : "5.5rem"} />
          <IdField label="ID" compact={compact} barWidth={compact ? "3.25rem" : "4rem"} />
          <IdField
            label="Clear"
            compact={compact}
            barWidth={compact ? "2.5rem" : "3rem"}
          />
        </div>

        <span
          aria-hidden
          className={cn(
            "shrink-0 self-center rounded border border-zinc-700/60 bg-zinc-800/50",
            compact ? "h-5 w-5" : "h-6 w-6",
          )}
        />
      </div>

      <div
        className={cn(
          "border-t border-zinc-800/80 bg-black/20 text-center font-mono uppercase tracking-[0.08em] text-zinc-600",
          compact ? "px-2 py-0.5 text-[7px]" : "px-3 py-1 text-[8px]",
        )}
      >
        Unauthorized disclosure prohibited
      </div>
    </div>
  );
}

export function ProfileClassifiedCard({
  avatarSrc,
  avatarAlt = "Profile photo",
  className,
  compact = false,
}: ProfileClassifiedCardProps) {
  return (
    <ClassifiedIdCard
      avatarSrc={avatarSrc}
      avatarAlt={avatarAlt}
      compact={compact}
      className={cn(compact && "inline-flex shrink-0 flex-col", className)}
    />
  );
}

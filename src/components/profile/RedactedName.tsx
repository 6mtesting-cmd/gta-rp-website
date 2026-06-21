import type { CSSProperties } from "react";

import { cn } from "@/lib/cn";
import { isRedactedDisplayName } from "@/lib/classified-display";

type RedactedNameProps = {
  name: string;
  className?: string;
  style?: CSSProperties;
};

export function RedactedName({ name, className, style }: RedactedNameProps) {
  if (isRedactedDisplayName(name)) {
    return (
      <span
        className={cn(
          "font-mono text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500",
          className,
        )}
      >
        {name}
      </span>
    );
  }

  return (
    <span className={className} style={style} suppressHydrationWarning>
      {name}
    </span>
  );
}

export function avatarInitialFromName(name: string, fallback = "?"): string {
  if (isRedactedDisplayName(name)) return "█";
  return name.slice(0, 1).toUpperCase() || fallback;
}

import type { CSSProperties, ReactNode } from "react";

import { cn } from "@/lib/cn";

export function roleColorBorderVars(
  color: string | null,
): CSSProperties | undefined {
  if (!color) return undefined;
  return { "--staff-role-color": color } as CSSProperties;
}

function roleColorGradientBorderStyle(color: string): CSSProperties {
  return {
    ...roleColorBorderVars(color),
    backgroundImage: `linear-gradient(135deg, ${color}, color-mix(in srgb, ${color} 45%, white), ${color})`,
    backgroundSize: "200% 200%",
    animation: "role-name-shimmer 3.5s ease-in-out infinite",
  };
}

const INNER_RADIUS: Record<string, string> = {
  "rounded-xl": "rounded-[11px]",
  "rounded-2xl": "rounded-[15px]",
};

type RoleColorCardBorderProps = {
  color: string | null;
  enabled?: boolean;
  radiusClass?: string;
  className?: string;
  innerClassName?: string;
  children: ReactNode;
};

export function RoleColorCardBorder({
  color,
  enabled = true,
  radiusClass = "rounded-xl",
  className,
  innerClassName,
  children,
}: RoleColorCardBorderProps) {
  if (!enabled || !color) {
    return (
      <div className={cn(radiusClass, "border border-border", className)}>
        {children}
      </div>
    );
  }

  const innerRadius = INNER_RADIUS[radiusClass] ?? "rounded-[11px]";

  return (
    <div
      className={cn(radiusClass, "p-px", className)}
      style={roleColorGradientBorderStyle(color)}
      suppressHydrationWarning
    >
      <div
        className={cn(
          innerRadius,
          "h-full bg-background",
          innerClassName,
        )}
      >
        {children}
      </div>
    </div>
  );
}

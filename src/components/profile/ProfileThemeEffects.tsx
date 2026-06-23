import type { ReactNode } from "react";

import { cn } from "@/lib/cn";
import type { ProfileThemeId } from "@/lib/profile-cosmetics";

type ProfileThemeOverlayProps = {
  themeId: ProfileThemeId;
  className?: string;
};

export function ProfileThemeOverlay({
  themeId,
  className,
}: ProfileThemeOverlayProps) {
  if (themeId === "classic") return null;

  return (
    <div
      aria-hidden
      key={themeId}
      className={cn(
        "profile-theme-overlay pointer-events-none absolute inset-0 z-10",
        `profile-theme-overlay--${themeId}`,
        className,
      )}
    />
  );
}

type ProfileThemeCardProps = {
  themeId: ProfileThemeId;
  className?: string;
  children: ReactNode;
};

export function ProfileThemeCard({
  themeId,
  className,
  children,
}: ProfileThemeCardProps) {
  return (
    <div
      className={cn(
        "profile-theme-card",
        themeId !== "classic" && `profile-theme-card--${themeId}`,
        className,
      )}
    >
      {children}
    </div>
  );
}

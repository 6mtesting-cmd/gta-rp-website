import type { ReactNode } from "react";

import { cn } from "@/lib/cn";
import type { ProfileThemeId } from "@/lib/profile-cosmetics";

type ProfileThemePanelProps = {
  themeId: ProfileThemeId;
  className?: string;
  children: ReactNode;
};

/** Theme styling for the profile body below the banner (name, ranks, stats). */
export function ProfileThemePanel({
  themeId,
  className,
  children,
}: ProfileThemePanelProps) {
  return (
    <div
      className={cn(
        "profile-theme-panel",
        themeId !== "classic" && `profile-theme-panel--${themeId}`,
        className,
      )}
    >
      <div className="profile-theme-panel__backdrop" aria-hidden />
      <div className="relative z-[1]">{children}</div>
    </div>
  );
}

type ProfileThemeCardProps = {
  className?: string;
  children: ReactNode;
};

export function ProfileThemeCard({ className, children }: ProfileThemeCardProps) {
  return <div className={cn("profile-theme-card", className)}>{children}</div>;
}

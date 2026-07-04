import type { CSSProperties } from "react";

import { ProfileAvatar } from "@/components/profile/ProfileAvatar";
import { cn } from "@/lib/cn";
import type { ProfileFrameId } from "@/lib/profile-cosmetics";

type ProfileAvatarWithFrameProps = {
  src: string;
  alt: string;
  ringColor: string | null;
  isOnline: boolean;
  frameId: ProfileFrameId;
  size?: number;
};

export function ProfileAvatarWithFrame({
  src,
  alt,
  ringColor,
  isOnline,
  frameId,
  size = 112,
}: ProfileAvatarWithFrameProps) {
  return (
    <div
      className={cn("profile-avatar-frame", `profile-avatar-frame--${frameId}`)}
      style={{
        width: size,
        height: size,
        ...(ringColor
          ? ({ "--profile-frame-color": ringColor } as CSSProperties)
          : null),
      }}
      suppressHydrationWarning
    >
      <div className="profile-avatar-frame__photo">
        <ProfileAvatar
          src={src}
          alt={alt}
          ringColor={frameId === "none" ? ringColor : null}
          isOnline={isOnline}
          size={size}
        />
      </div>
    </div>
  );
}

import Image from "next/image";

import { cn } from "@/lib/cn";
import {
  isAnimatedImageUrl,
  supportsNextImageOptimization,
} from "@/lib/profile-image-display";

type ProfileAvatarProps = {
  src: string;
  alt: string;
  ringColor: string | null;
  isOnline: boolean;
  size?: number;
};

export function ProfileAvatar({
  src,
  alt,
  ringColor,
  isOnline,
  size = 112,
}: ProfileAvatarProps) {
  const ringClasses = cn(
    "h-full w-full rounded-full bg-background object-cover ring-4",
    ringColor ? "ring-transparent" : "ring-white/15",
  );
  const ringStyle = ringColor
    ? {
        boxShadow: `0 0 0 3px ${ringColor}, 0 0 0 6px color-mix(in srgb, ${ringColor} 30%, transparent)`,
      }
    : undefined;
  const useOptimizer =
    supportsNextImageOptimization(src) && !isAnimatedImageUrl(src);
  const sourceSize = size * 2;

  return (
    <div
      className="relative inline-block shrink-0"
      style={{ width: size, height: size }}
      suppressHydrationWarning
    >
      {useOptimizer ? (
        <Image
          src={src}
          alt={alt}
          width={sourceSize}
          height={sourceSize}
          quality={95}
          className={ringClasses}
          style={ringStyle}
        />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          width={sourceSize}
          height={sourceSize}
          className={ringClasses}
          style={ringStyle}
          decoding="async"
          suppressHydrationWarning
        />
      )}
      <span
        className={cn(
          "absolute bottom-1 right-1 block rounded-full border-2 border-background",
          isOnline ? "bg-emerald-500" : "bg-zinc-600",
        )}
        style={{
          width: Math.max(12, size * 0.16),
          height: Math.max(12, size * 0.16),
        }}
        aria-label={isOnline ? "Online" : "Offline"}
        title={isOnline ? "Online" : "Offline"}
        suppressHydrationWarning
      />
    </div>
  );
}

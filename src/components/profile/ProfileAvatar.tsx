import { cn } from "@/lib/cn";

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
  // src may come from an arbitrary whitelisted host (custom avatar) as well as
  // the Discord CDN, so use a plain <img> to avoid next/image host config.
  return (
    <div
      className="relative inline-block shrink-0"
      style={{ width: size, height: size }}
      suppressHydrationWarning
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        width={size}
        height={size}
        className={cn(
          "h-full w-full rounded-full bg-background object-cover ring-4",
          ringColor ? "ring-transparent" : "ring-white/15",
        )}
        style={
          ringColor
            ? {
                boxShadow: `0 0 0 3px ${ringColor}, 0 0 0 6px color-mix(in srgb, ${ringColor} 30%, transparent)`,
              }
            : undefined
        }
        suppressHydrationWarning
      />
      <span
        className={cn(
          "absolute bottom-1 right-1 block rounded-full border-2 border-background",
          isOnline ? "bg-emerald-500" : "bg-zinc-600",
        )}
        style={{ width: Math.max(12, size * 0.16), height: Math.max(12, size * 0.16) }}
        aria-label={isOnline ? "Online" : "Offline"}
        title={isOnline ? "Online" : "Offline"}
        suppressHydrationWarning
      />
    </div>
  );
}

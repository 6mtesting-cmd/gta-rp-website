import { cn } from "@/lib/cn";
import type { BannerStyle } from "@/lib/profile-types";

type ProfileBannerProps = {
  banner: BannerStyle;
  className?: string;
};

export function ProfileBanner({ banner, className }: ProfileBannerProps) {
  if (banner.type === "image") {
    return (
      // User-provided banner image from an arbitrary https host: use a plain
      // <img> to avoid next/image remotePatterns config.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={banner.url}
        alt="Profile banner"
        className={cn(
          "h-48 w-full rounded-t-2xl object-cover sm:h-56",
          className,
        )}
      />
    );
  }

  return (
    <div
      className={cn("h-48 w-full rounded-t-2xl sm:h-56", className)}
      style={{
        background: `linear-gradient(135deg, ${banner.color}, color-mix(in srgb, ${banner.color} 35%, #07070b))`,
      }}
      suppressHydrationWarning
      aria-hidden
    />
  );
}

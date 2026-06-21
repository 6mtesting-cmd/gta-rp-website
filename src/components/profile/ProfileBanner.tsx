import Image from "next/image";

import { cn } from "@/lib/cn";
import {
  isAnimatedImageUrl,
  supportsNextImageOptimization,
} from "@/lib/profile-image-display";
import type { BannerStyle } from "@/lib/profile-types";

type ProfileBannerProps = {
  banner: BannerStyle;
  className?: string;
};

const shellClassName =
  "relative h-48 w-full overflow-hidden rounded-t-2xl bg-zinc-900 sm:h-56";

export function ProfileBanner({ banner, className }: ProfileBannerProps) {
  if (banner.type === "image") {
    const url = banner.url;
    const useOptimizer =
      supportsNextImageOptimization(url) && !isAnimatedImageUrl(url);

    if (useOptimizer) {
      return (
        <div className={cn(shellClassName, className)}>
          <Image
            src={url}
            alt="Profile banner"
            fill
            priority
            quality={95}
            sizes="(max-width: 1152px) 100vw, 1152px"
            className="object-cover object-center"
          />
        </div>
      );
    }

    return (
      <div className={cn(shellClassName, className)}>
        {/* GIFs and legacy hosts stay on a plain img so animation is preserved. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt="Profile banner"
          className="h-full w-full object-cover object-center"
          decoding="async"
        />
      </div>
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

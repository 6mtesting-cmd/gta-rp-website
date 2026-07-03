import Image from "next/image";

import { siteLogoPath } from "@/lib/site-config";

type SiteLogoProps = {
  siteName: string;
  className?: string;
  size?: number;
  priority?: boolean;
};

export function SiteLogo({
  siteName,
  className = "h-10 w-10 shrink-0 object-contain sm:h-11 sm:w-11",
  size = 44,
  priority = false,
}: SiteLogoProps) {
  return (
    <Image
      src={siteLogoPath}
      alt={`${siteName} logo`}
      width={size}
      height={size}
      className={className}
      priority={priority}
    />
  );
}

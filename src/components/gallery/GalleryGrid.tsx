import Image from "next/image";

import { ContentCard } from "@/components/layout/ContentCard";
import {
  GALLERY_CATEGORY_LABELS,
  type GalleryImage,
} from "@/lib/gallery-store";

type GalleryGridProps = {
  images: GalleryImage[];
  emptyLabel?: string;
};

export function GalleryGrid({
  images,
  emptyLabel = "No gallery images yet. Check back soon.",
}: GalleryGridProps) {
  if (images.length === 0) {
    return (
      <ContentCard>
        <p className="text-sm text-zinc-500">{emptyLabel}</p>
      </ContentCard>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {images.map((image) => (
        <ContentCard key={image.id} className="overflow-hidden p-0">
          <div className="relative aspect-[4/3] bg-black/20">
            <Image
              src={image.url}
              alt={image.title}
              fill
              className="object-cover"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            />
          </div>
          <div className="p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-violet-400">
              {GALLERY_CATEGORY_LABELS[image.category]}
            </p>
            <h3 className="mt-1 font-semibold text-white">{image.title}</h3>
          </div>
        </ContentCard>
      ))}
    </div>
  );
}

import Image from "next/image";
import Link from "next/link";

import type { GalleryImage } from "@/lib/gallery-store";

type HomeGalleryStripProps = {
  images: GalleryImage[];
};

export function HomeGalleryStrip({ images }: HomeGalleryStripProps) {
  if (images.length === 0) return null;

  const latest = images.slice(0, 4);

  return (
    <section>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white">Latest from the gallery</h2>
          <p className="mt-1 text-sm text-zinc-400">
            Screenshots and community media as we build toward launch.
          </p>
        </div>
        <Link
          href="/gallery"
          className="text-sm font-semibold text-violet-300 transition hover:text-violet-200"
        >
          View gallery
        </Link>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {latest.map((image) => (
          <li key={image.id}>
            <Link
              href="/gallery"
              className="group block overflow-hidden rounded-2xl border border-border bg-surface"
            >
              <div className="relative aspect-[4/3] bg-black/20">
                <Image
                  src={image.url}
                  alt={image.title}
                  fill
                  className="object-cover transition group-hover:scale-[1.02]"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                />
              </div>
              <p className="truncate px-3 py-2 text-sm text-zinc-300">{image.title}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";

import { ContentCard } from "@/components/layout/ContentCard";
import { cn } from "@/lib/cn";
import type { GalleryImage } from "@/lib/gallery-store";

const GALLERY_CATEGORIES = ["server", "departments", "community"] as const;
type GalleryCategory = (typeof GALLERY_CATEGORIES)[number];

const GALLERY_CATEGORY_LABELS: Record<GalleryCategory, string> = {
  server: "Server",
  departments: "Departments",
  community: "Community",
};

type GalleryGridProps = {
  images: GalleryImage[];
  emptyLabel?: string;
};

export function GalleryGrid({
  images,
  emptyLabel = "No gallery images yet. Check back soon.",
}: GalleryGridProps) {
  const [category, setCategory] = useState<"all" | GalleryCategory>("all");
  const [activeId, setActiveId] = useState<number | null>(null);

  const visible = useMemo(() => {
    if (category === "all") return images;
    return images.filter((image) => image.category === category);
  }, [images, category]);

  const active = visible.find((image) => image.id === activeId) ?? null;

  useEffect(() => {
    if (activeId == null) return;

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setActiveId(null);
    }

    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [activeId]);

  if (images.length === 0) {
    return (
      <ContentCard>
        <p className="text-sm text-zinc-500">{emptyLabel}</p>
      </ContentCard>
    );
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap gap-2">
        {(["all", ...GALLERY_CATEGORIES] as const).map((value) => {
          const selected = category === value;
          return (
            <button
              key={value}
              type="button"
              onClick={() => setCategory(value)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs font-medium uppercase tracking-wider transition",
                selected
                  ? "border-violet-500/50 bg-violet-500/15 text-violet-200"
                  : "border-border bg-white/[0.03] text-zinc-400 hover:text-white",
              )}
            >
              {value === "all" ? "All" : GALLERY_CATEGORY_LABELS[value]}
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <p className="text-sm text-zinc-500">No images in this category yet.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((image) => (
            <button
              key={image.id}
              type="button"
              onClick={() => setActiveId(image.id)}
              className="text-left"
            >
              <ContentCard className="overflow-hidden p-0 transition hover:border-white/25">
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
            </button>
          ))}
        </div>
      )}

      {active ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close gallery preview"
            onClick={() => setActiveId(null)}
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
          />
          <div className="relative z-10 w-full max-w-4xl overflow-hidden rounded-2xl border border-border bg-background shadow-2xl">
            <div className="relative aspect-[16/10] bg-black">
              <Image
                src={active.url}
                alt={active.title}
                fill
                className="object-contain"
                sizes="100vw"
              />
            </div>
            <div className="flex items-start justify-between gap-4 p-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-violet-400">
                  {GALLERY_CATEGORY_LABELS[active.category]}
                </p>
                <h3 className="mt-1 text-lg font-semibold text-white">
                  {active.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveId(null)}
                className="rounded-lg px-2 py-1 text-zinc-400 hover:bg-white/5 hover:text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

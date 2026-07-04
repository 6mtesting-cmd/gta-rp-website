"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

import { ContentCard } from "@/components/layout/ContentCard";
import { cn } from "@/lib/cn";
import {
  GALLERY_CATEGORIES,
  GALLERY_CATEGORY_LABELS,
  type GalleryCategory,
  type GalleryImage,
} from "@/lib/gallery-store";

export function GalleryManager() {
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<GalleryCategory>("community");
  const [sortOrder, setSortOrder] = useState("0");
  const [file, setFile] = useState<File | null>(null);

  const inputClass =
    "w-full rounded-xl border border-border bg-white/[0.04] px-4 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-violet-500/50 focus:outline-none focus:ring-2 focus:ring-violet-500/30";

  async function loadImages() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/gallery", { credentials: "include" });
      const data = (await response.json().catch(() => ({}))) as {
        images?: GalleryImage[];
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to load gallery.");
      }
      setImages(data.images ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load gallery.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadImages();
  }, []);

  async function handleUpload(event: React.FormEvent) {
    event.preventDefault();
    if (!file) {
      setError("Choose an image file to upload.");
      return;
    }

    setUploading(true);
    setError(null);
    setSaved(false);

    const formData = new FormData();
    formData.set("title", title);
    formData.set("category", category);
    formData.set("sortOrder", sortOrder);
    formData.set("file", file);

    try {
      const response = await fetch("/api/admin/gallery", {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to upload image.");
      }

      setTitle("");
      setCategory("community");
      setSortOrder("0");
      setFile(null);
      setSaved(true);
      await loadImages();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload image.");
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm("Delete this gallery image?")) return;

    setError(null);
    try {
      const response = await fetch(`/api/admin/gallery?id=${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to delete image.");
      }
      setImages((current) => current.filter((image) => image.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete image.");
    }
  }

  return (
    <div className="mt-8 space-y-8">
      {error ? (
        <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
          {error}
        </p>
      ) : null}
      {saved ? (
        <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">
          Image uploaded.
        </p>
      ) : null}

      <ContentCard>
        <h2 className="text-lg font-semibold text-white">Upload image</h2>
        <form onSubmit={handleUpload} className="mt-6 space-y-4">
          <div className="space-y-2">
            <label htmlFor="gallery-title" className="block text-sm font-medium text-zinc-300">
              Title
            </label>
            <input
              id="gallery-title"
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className={inputClass}
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="gallery-category" className="block text-sm font-medium text-zinc-300">
                Category
              </label>
              <select
                id="gallery-category"
                value={category}
                onChange={(event) =>
                  setCategory(event.target.value as GalleryCategory)
                }
                className={inputClass}
              >
                {GALLERY_CATEGORIES.map((value) => (
                  <option key={value} value={value}>
                    {GALLERY_CATEGORY_LABELS[value]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label htmlFor="gallery-sort" className="block text-sm font-medium text-zinc-300">
                Sort order
              </label>
              <input
                id="gallery-sort"
                type="number"
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="gallery-file" className="block text-sm font-medium text-zinc-300">
              Image file
            </label>
            <input
              id="gallery-file"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              className="block w-full text-sm text-zinc-400 file:mr-4 file:rounded-lg file:border-0 file:bg-violet-600 file:px-4 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-violet-500"
              required
            />
          </div>

          <button
            type="submit"
            disabled={uploading}
            className={cn(
              "rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-violet-500",
              uploading && "cursor-not-allowed opacity-60",
            )}
          >
            {uploading ? "Uploading..." : "Upload to gallery"}
          </button>
        </form>
      </ContentCard>

      <section>
        <h2 className="text-lg font-semibold text-white">Gallery images</h2>
        {loading ? (
          <p className="mt-4 text-sm text-zinc-500">Loading...</p>
        ) : images.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-500">No images uploaded yet.</p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
                <div className="flex items-start justify-between gap-3 p-4">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-violet-400">
                      {GALLERY_CATEGORY_LABELS[image.category]}
                    </p>
                    <h3 className="mt-1 font-semibold text-white">{image.title}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDelete(image.id)}
                    className="rounded-lg border border-red-500/30 px-3 py-1.5 text-xs font-medium text-red-300 transition hover:bg-red-500/10"
                  >
                    Delete
                  </button>
                </div>
              </ContentCard>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

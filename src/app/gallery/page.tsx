import Link from "next/link";

import { GalleryGrid } from "@/components/gallery/GalleryGrid";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { listGalleryImages } from "@/lib/gallery-store";

export const metadata = {
  title: "Gallery",
  description:
    "Screenshots, department branding, and community media from Leonida State.",
};

export const dynamic = "force-dynamic";

export default async function GalleryPage() {
  const images = await listGalleryImages();

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Community"
        title="Gallery"
        description="Screenshots, previews, and community media as we build toward launch."
      />

      <div className="mt-10">
        <GalleryGrid images={images} />
      </div>

      {images.length === 0 ? (
        <p className="mt-6 text-sm text-zinc-500">
          Want to see more? Follow{" "}
          <Link href="/updates" className="text-violet-300 hover:text-violet-200">
            community updates
          </Link>{" "}
          and join Discord for the latest previews.
        </p>
      ) : null}
    </PageContainer>
  );
}

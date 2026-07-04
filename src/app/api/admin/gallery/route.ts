import { NextResponse } from "next/server";

import {
  createGalleryImage,
  deleteGalleryImage,
  listGalleryImages,
  parseGalleryCategory,
} from "@/lib/gallery-store";
import { uploadGalleryImage } from "@/lib/gallery-media-upload";
import { requirePermission } from "@/lib/permissions";

export async function GET(request: Request) {
  const gate = await requirePermission(request, "settings.manage");
  if (gate.error) return gate.error;

  try {
    const images = await listGalleryImages();
    return NextResponse.json({ images });
  } catch (error) {
    console.error("GET /api/admin/gallery failed:", error);
    return NextResponse.json(
      { error: "Failed to load gallery." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const gate = await requirePermission(request, "settings.manage");
  if (gate.error) return gate.error;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid upload payload." }, { status: 400 });
  }

  const title = String(formData.get("title") ?? "").trim();
  const category = parseGalleryCategory(formData.get("category"));
  const sortOrderRaw = String(formData.get("sortOrder") ?? "0");
  const sortOrder = Number.parseInt(sortOrderRaw, 10);
  const file = formData.get("file");

  if (!title) {
    return NextResponse.json({ error: "Title is required." }, { status: 400 });
  }
  if (!category) {
    return NextResponse.json({ error: "Valid category is required." }, { status: 400 });
  }
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Choose an image file to upload." }, { status: 400 });
  }

  try {
    const url = await uploadGalleryImage(file);
    const image = await createGalleryImage({
      title,
      category,
      url,
      sortOrder: Number.isFinite(sortOrder) ? sortOrder : 0,
    });
    return NextResponse.json({ image }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/gallery failed:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Could not upload gallery image.",
      },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  const gate = await requirePermission(request, "settings.manage");
  if (gate.error) return gate.error;

  const url = new URL(request.url);
  const id = Number.parseInt(url.searchParams.get("id") ?? "", 10);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Valid image id is required." }, { status: 400 });
  }

  try {
    await deleteGalleryImage(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/admin/gallery failed:", error);
    return NextResponse.json(
      { error: "Failed to delete gallery image." },
      { status: 500 },
    );
  }
}

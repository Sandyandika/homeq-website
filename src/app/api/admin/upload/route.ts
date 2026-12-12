import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_SIZE_BYTES,
  MAX_LISTING_PHOTOS,
  processAndUploadImage,
  type StorageFolder,
} from "@/lib/storage";

export async function POST(request: Request) {
  const auth = await requireRole([UserRole.ADMIN]);
  if (!auth.ok) return auth.response;

  try {
    const formData = await request.formData();
    const folderRaw = String(formData.get("folder") || "listings");
    const folder: StorageFolder = folderRaw === "agents" ? "agents" : "listings";

    const entries = formData.getAll("files");
    const files = entries.filter((item): item is File => item instanceof File);

    if (files.length === 0) {
      return NextResponse.json(
        { error: "Minimal 1 file gambar harus dipilih." },
        { status: 400 }
      );
    }

    const maxCount = folder === "agents" ? 1 : MAX_LISTING_PHOTOS;
    if (files.length > maxCount) {
      return NextResponse.json(
        { error: `Maksimal ${maxCount} foto per unggahan.` },
        { status: 400 }
      );
    }

    for (const file of files) {
      if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
        return NextResponse.json(
          {
            error: `Format file "${file.name}" tidak didukung. Gunakan JPG, PNG, WebP, atau AVIF.`,
          },
          { status: 400 }
        );
      }
      if (file.size > MAX_IMAGE_SIZE_BYTES) {
        return NextResponse.json(
          {
            error: `Ukuran file "${file.name}" melebihi batas maksimal 5MB sebelum kompresi.`,
          },
          { status: 400 }
        );
      }
    }

    const uploaded = await Promise.all(
      files.map(async (file) => {
        const arrayBuffer = await file.arrayBuffer();
        const result = await processAndUploadImage({
          buffer: Buffer.from(arrayBuffer),
          folder,
        });
        return {
          originalName: file.name,
          url: result.url,
          sizeBytes: result.sizeBytes,
          storageMode: result.storageMode,
        };
      })
    );

    return NextResponse.json(
      {
        files: uploaded,
        urls: uploaded.map((item) => item.url),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { error: "Gagal memproses dan mengunggah gambar." },
      { status: 500 }
    );
  }
}

import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { randomUUID } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import sharp from "sharp";

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
export const MAX_LISTING_PHOTOS = 10;
export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
]);

export type StorageFolder = "listings" | "agents";

function isCloudStorageConfigured(): boolean {
  return Boolean(
    process.env.STORAGE_ACCESS_KEY_ID &&
      process.env.STORAGE_SECRET_ACCESS_KEY &&
      process.env.STORAGE_BUCKET
  );
}

function getS3Client(): S3Client {
  return new S3Client({
    region: process.env.STORAGE_REGION || "auto",
    endpoint: process.env.STORAGE_ENDPOINT || undefined,
    credentials: {
      accessKeyId: process.env.STORAGE_ACCESS_KEY_ID || "",
      secretAccessKey: process.env.STORAGE_SECRET_ACCESS_KEY || "",
    },
  });
}

/**
 * Mengonversi gambar ke format WebP teroptimasi (maks. 1600x1200)
 * lalu mengunggahnya ke Cloudflare R2 / AWS S3 (atau fallback lokal saat dev).
 */
export async function processAndUploadImage(params: {
  buffer: Buffer;
  folder: StorageFolder;
}): Promise<{ url: string; sizeBytes: number; storageMode: "cloud" | "local" }> {
  const webpBuffer = await sharp(params.buffer)
    .rotate()
    .resize({
      width: 1600,
      height: 1200,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 82 })
    .toBuffer();

  const fileName = `${Date.now()}-${randomUUID().slice(0, 8)}.webp`;
  const key = `${params.folder}/${fileName}`;

  if (isCloudStorageConfigured()) {
    const bucket = process.env.STORAGE_BUCKET!;
    const client = getS3Client();

    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: webpBuffer,
        ContentType: "image/webp",
        CacheControl: "public, max-age=31536000, immutable",
      })
    );

    const cdnBase = (process.env.STORAGE_PUBLIC_CDN_URL || "").replace(
      /\/+$/,
      ""
    );
    const url = cdnBase ? `${cdnBase}/${key}` : `/${key}`;
    return { url, sizeBytes: webpBuffer.length, storageMode: "cloud" };
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Konfigurasi cloud storage (STORAGE_ACCESS_KEY_ID, STORAGE_SECRET_ACCESS_KEY, STORAGE_BUCKET) wajib diisi di lingkungan produksi."
    );
  }

  // Fallback penyimpanan lokal untuk lingkungan pengembangan tanpa kredensial R2/S3
  const targetDir = path.join(process.cwd(), "public", "uploads", params.folder);
  await mkdir(targetDir, { recursive: true });
  await writeFile(path.join(targetDir, fileName), webpBuffer);

  return {
    url: `/uploads/${params.folder}/${fileName}`,
    sizeBytes: webpBuffer.length,
    storageMode: "local",
  };
}

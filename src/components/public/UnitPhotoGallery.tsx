"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { Building2, ChevronLeft, ChevronRight, Grid2x2, X } from "lucide-react";

interface UnitPhotoGalleryProps {
  photos: string[];
  title: string;
}

export function UnitPhotoGallery({ photos, title }: UnitPhotoGalleryProps) {
  const gallery = photos.slice(0, 10);
  const [mobileIndex, setMobileIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    setMobileIndex(0);
    setLightboxIndex(null);
  }, [photos]);

  const closeLightbox = useCallback(() => setLightboxIndex(null), []);

  const showPrev = useCallback(() => {
    setLightboxIndex((prev) =>
      prev === null ? null : (prev - 1 + gallery.length) % gallery.length
    );
  }, [gallery.length]);

  const showNext = useCallback(() => {
    setLightboxIndex((prev) =>
      prev === null ? null : (prev + 1) % gallery.length
    );
  }, [gallery.length]);

  useEffect(() => {
    if (lightboxIndex === null) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") showPrev();
      if (e.key === "ArrowRight") showNext();
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [lightboxIndex, closeLightbox, showPrev, showNext]);

  if (gallery.length === 0) {
    return (
      <div className="mb-6 flex h-56 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-slate-400">
        <Building2 className="h-9 w-9 opacity-60" aria-hidden="true" />
        <p className="text-sm font-medium">
          Belum ada foto terunggah untuk tipe ini.
        </p>
      </div>
    );
  }

  const extraCount = Math.max(0, gallery.length - 5);
  const previewPhotos = gallery.slice(0, 5);

  return (
    <>
      <div className="relative mb-6">
        {/* Mobile Slider */}
        <div className="relative overflow-hidden rounded-2xl bg-slate-100 md:hidden">
          <button
            type="button"
            onClick={() => setLightboxIndex(mobileIndex)}
            aria-label={`Buka foto ${mobileIndex + 1} dari ${gallery.length}`}
            className="relative block aspect-[16/10] w-full cursor-pointer border-0 bg-transparent p-0"
          >
            <Image
              src={gallery[mobileIndex]}
              alt={`${title} foto ${mobileIndex + 1}`}
              fill
              priority={mobileIndex === 0}
              sizes="100vw"
              className="object-cover"
            />
          </button>

          {gallery.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setMobileIndex(
                    (prev) => (prev - 1 + gallery.length) % gallery.length
                  )
                }
                aria-label="Foto sebelumnya"
                className="absolute top-1/2 left-2.5 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-slate-900/60 text-white backdrop-blur-xs"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setMobileIndex((prev) => (prev + 1) % gallery.length)
                }
                aria-label="Foto berikutnya"
                className="absolute top-1/2 right-2.5 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-slate-900/60 text-white backdrop-blur-xs"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </>
          )}

          <span className="absolute right-3 bottom-3 rounded-lg bg-slate-900/75 px-2.5 py-1 text-xs font-bold text-white backdrop-blur-xs">
            {mobileIndex + 1} / {gallery.length}
          </span>
        </div>

        {/* Desktop Bento Grid (1 Besar + 4 Kecil) */}
        <div
          className={`hidden gap-2 overflow-hidden rounded-2xl md:grid md:h-[420px] lg:h-[460px] ${
            previewPhotos.length === 1
              ? "grid-cols-1"
              : previewPhotos.length === 2
                ? "grid-cols-2"
                : "grid-cols-4 grid-rows-2"
          }`}
        >
          {/* Main Hero Photo */}
          <button
            type="button"
            onClick={() => setLightboxIndex(0)}
            aria-label={`Lihat foto utama ${title}`}
            className={`group relative cursor-pointer overflow-hidden border-0 bg-slate-100 p-0 ${
              previewPhotos.length >= 3 ? "col-span-2 row-span-2" : ""
            }`}
          >
            <Image
              src={previewPhotos[0]}
              alt={`${title} foto utama`}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 55vw"
              className="object-cover transition duration-300 group-hover:scale-[1.02]"
            />
          </button>

          {/* Secondary Photos */}
          {previewPhotos.slice(1).map((url, idx) => {
            const actualIndex = idx + 1;
            const isLast = actualIndex === previewPhotos.length - 1;
            const spanClass =
              previewPhotos.length === 3
                ? "col-span-2 row-span-1"
                : previewPhotos.length === 4 && actualIndex === 3
                  ? "col-span-2 row-span-1"
                  : "";

            return (
              <button
                key={`${url}-${actualIndex}`}
                type="button"
                onClick={() => setLightboxIndex(actualIndex)}
                aria-label={`Lihat foto ${actualIndex + 1} ${title}`}
                className={`group relative cursor-pointer overflow-hidden border-0 bg-slate-100 p-0 ${spanClass}`}
              >
                <Image
                  src={url}
                  alt={`${title} foto ${actualIndex + 1}`}
                  fill
                  sizes="(max-width: 1024px) 50vw, 25vw"
                  className="object-cover transition duration-300 group-hover:scale-[1.04]"
                />
                {isLast && extraCount > 0 && (
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-950/45 text-sm font-extrabold text-white transition group-hover:bg-slate-950/55">
                    +{extraCount} foto lainnya
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Floating "Lihat semua foto" Button */}
        {gallery.length > 1 && (
          <button
            type="button"
            onClick={() => setLightboxIndex(0)}
            className="absolute right-4 bottom-4 hidden cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white/95 px-4 py-2 text-xs font-bold text-[#0b2058] shadow-md backdrop-blur-xs transition hover:bg-white md:inline-flex"
          >
            <Grid2x2 className="h-4 w-4 text-[#082c78]" aria-hidden="true" />
            Lihat semua {gallery.length} foto
          </button>
        )}
      </div>

      {/* Fullscreen Lightbox Modal */}
      {lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Galeri foto ${title}`}
          className="animate-modal-fade fixed inset-0 z-50 flex flex-col bg-slate-950/95 p-4 text-white backdrop-blur-sm sm:p-6"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeLightbox();
          }}
        >
          {/* Top Bar */}
          <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 pb-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white">{title}</p>
              <p className="text-xs text-slate-300">
                Foto {lightboxIndex + 1} dari {gallery.length}
              </p>
            </div>
            <button
              type="button"
              onClick={closeLightbox}
              aria-label="Tutup galeri foto"
              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/20"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {/* Main Lightbox Image */}
          <div className="relative mx-auto flex w-full max-w-6xl flex-1 items-center justify-center">
            <div className="relative h-full max-h-[68vh] w-full overflow-hidden rounded-2xl">
              <Image
                src={gallery[lightboxIndex]}
                alt={`${title} foto ${lightboxIndex + 1}`}
                fill
                sizes="100vw"
                className="object-contain"
              />
            </div>

            {gallery.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={showPrev}
                  aria-label="Foto sebelumnya"
                  className="absolute left-2 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-slate-900/70 text-white backdrop-blur-xs transition hover:bg-slate-800 sm:left-4"
                >
                  <ChevronLeft className="h-6 w-6" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={showNext}
                  aria-label="Foto berikutnya"
                  className="absolute right-2 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-slate-900/70 text-white backdrop-blur-xs transition hover:bg-slate-800 sm:right-4"
                >
                  <ChevronRight className="h-6 w-6" aria-hidden="true" />
                </button>
              </>
            )}
          </div>

          {/* Thumbnail Strip */}
          {gallery.length > 1 && (
            <div className="mx-auto mt-4 flex w-full max-w-4xl items-center justify-center gap-2 overflow-x-auto pb-1">
              {gallery.map((url, idx) => {
                const isActive = idx === lightboxIndex;
                return (
                  <button
                    key={`${url}-thumb-${idx}`}
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    aria-label={`Pilih foto ${idx + 1}`}
                    className={`relative h-14 w-20 shrink-0 cursor-pointer overflow-hidden rounded-lg border-2 p-0 transition ${
                      isActive
                        ? "border-cyan-400 opacity-100"
                        : "border-transparent opacity-50 hover:opacity-90"
                    }`}
                  >
                    <Image
                      src={url}
                      alt={`Thumbnail ${idx + 1}`}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </>
  );
}

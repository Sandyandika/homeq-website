"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Bath,
  BedDouble,
  Building2,
  ChevronLeft,
  ChevronRight,
  Gift,
  Heart,
  Layers,
  Maximize2,
} from "lucide-react";
import {
  calculateAnnuityMonthlyInstallment,
  formatRupiah,
} from "@/lib/format";
import { useListingFavorites } from "./useListingFavorites";

export interface HotDealTickerItem {
  id: number;
  projectId: number;
  projectName: string;
  location?: string | null;
  titleType: string;
  propertyCategory?: string | null;
  basePrice: number;
  promoDetails: string | null;
  coverPhoto?: string | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  floors?: number | null;
  landArea?: number | null;
  buildingArea?: number | null;
}

interface HotDealsTickerProps {
  items: HotDealTickerItem[];
  lowestFixedRate?: number;
  onOpenHotDeals: () => void;
}

function formatShortMonthlyRupiah(amount: number): string {
  if (amount >= 1_000_000_000) {
    const val = (amount / 1_000_000_000).toFixed(1).replace(/\.0$/, "");
    return `Rp ${val.replace(".", ",")} M/bln`;
  }
  if (amount >= 1_000_000) {
    const val = Math.round(amount / 1_000_000);
    return `Rp ${val} Jt/bln`;
  }
  if (amount >= 1_000) {
    const val = Math.round(amount / 1_000);
    return `Rp ${val} Rb/bln`;
  }
  return `${formatRupiah(amount)}/bln`;
}

function extractPromoPill(promoDetails: string | null): string | null {
  if (!promoDetails) return null;
  const discountMatch = promoDetails.match(
    /(diskon\s*(?:s\/?d|hingga|up to)?\s*\d+(?:[.,]\d+)?%)/i
  );
  if (discountMatch) return discountMatch[1].trim();
  const dpMatch = promoDetails.match(/(dp\s*\d+(?:[.,]\d+)?%)/i);
  if (dpMatch) return dpMatch[1].trim();
  return null;
}

function formatCategoryLabel(category: string): string {
  const cleaned = category.trim();
  if (!cleaned) return "Lainnya";
  return cleaned
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatAreaValue(value: number): string {
  return Number.isInteger(value)
    ? `${value}m²`
    : `${value.toFixed(1).replace(".", ",")}m²`;
}

export function HotDealsTicker({
  items,
  lowestFixedRate = 5.5,
  onOpenHotDeals,
}: HotDealsTickerProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [activeIndex, setActiveIndex] = useState(0);
  const { favorites, toggleFavorite } = useListingFavorites();

  const categories = useMemo(() => {
    const unique = new Map<string, string>();
    for (const item of items) {
      const raw = item.propertyCategory?.trim();
      if (!raw) continue;
      const key = raw.toUpperCase();
      if (!unique.has(key)) {
        unique.set(key, formatCategoryLabel(raw));
      }
    }
    return Array.from(unique.entries()).map(([key, label]) => ({ key, label }));
  }, [items]);

  const filteredItems = useMemo(() => {
    if (selectedCategory === "ALL") return items;
    return items.filter(
      (item) => (item.propertyCategory || "").trim().toUpperCase() === selectedCategory
    );
  }, [items, selectedCategory]);

  useEffect(() => {
    setActiveIndex(0);
    trackRef.current?.scrollTo({ left: 0, behavior: "smooth" });
  }, [selectedCategory]);

  if (items.length === 0) return null;

  const dotCount = Math.max(1, Math.min(filteredItems.length, 6));

  function handleTrackScroll() {
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 0 || dotCount <= 1) {
      setActiveIndex(0);
      return;
    }
    const ratio = el.scrollLeft / maxScroll;
    setActiveIndex(Math.min(dotCount - 1, Math.round(ratio * (dotCount - 1))));
  }

  function scrollByCards(direction: "prev" | "next") {
    const el = trackRef.current;
    if (!el) return;
    const distance = Math.max(260, el.clientWidth * 0.65);
    el.scrollBy({
      left: direction === "next" ? distance : -distance,
      behavior: "smooth",
    });
  }

  function scrollToDot(index: number) {
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 0 || dotCount <= 1) return;
    const targetLeft = (index / (dotCount - 1)) * maxScroll;
    el.scrollTo({ left: targetLeft, behavior: "smooth" });
    setActiveIndex(index);
  }

  return (
    <section
      className="mx-auto mt-14 max-w-[1320px] px-4 sm:px-6"
      aria-labelledby="hot-deals-title"
    >
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-[0.06em] text-emerald-600 uppercase">
            <BadgeCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Offer of the Month • Promo Terbatas</span>
          </div>
          <h2
            id="hot-deals-title"
            className="text-2xl font-extrabold tracking-tight text-[#0b1730] sm:text-[32px] sm:leading-tight"
          >
            Promo Pilihan Bulan Ini
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">
            Penawaran khusus, diskon eksklusif, dan bonus langsung dari unit
            pilihan terkurasi.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenHotDeals}
          className="inline-flex w-fit shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#0b1730] shadow-xs transition hover:border-[#0b1730] hover:bg-slate-50"
        >
          <span>Lihat Semua Promo</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Filter Pills + Carousel Controls */}
      <div className="mt-6 mb-5 flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <div
          className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1 md:pb-0"
          role="tablist"
          aria-label="Filter kategori promo"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === "ALL"}
            onClick={() => setSelectedCategory("ALL")}
            className={`shrink-0 cursor-pointer rounded-full border px-4 py-1.5 text-xs font-semibold transition sm:text-[13px] ${
              selectedCategory === "ALL"
                ? "border-[#0b1730] bg-[#0b1730] text-white"
                : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-[#0b1730]"
            }`}
          >
            Semua Promo
          </button>

          {categories.map((cat) => {
            const isActive = selectedCategory === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSelectedCategory(cat.key)}
                className={`shrink-0 cursor-pointer rounded-full border px-4 py-1.5 text-xs font-semibold transition sm:text-[13px] ${
                  isActive
                    ? "border-[#0b1730] bg-[#0b1730] text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-[#0b1730]"
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className="hidden shrink-0 items-center gap-3 md:flex">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {Array.from({ length: dotCount }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                tabIndex={-1}
                onClick={() => scrollToDot(idx)}
                className={`h-1.5 cursor-pointer rounded-full transition-all ${
                  idx === activeIndex
                    ? "w-2.5 bg-[#0b1730]"
                    : "w-1.5 bg-slate-300 hover:bg-slate-400"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollByCards("prev")}
              aria-label="Geser promo ke kiri"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-slate-400 hover:text-[#0b1730]"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scrollByCards("next")}
              aria-label="Geser promo ke kanan"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-slate-400 hover:text-[#0b1730]"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Cards Carousel */}
      <div
        ref={trackRef}
        onScroll={handleTrackScroll}
        className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2"
      >
        {filteredItems.map((item) => {
          const isFav = favorites.includes(item.id);
          const promoPill = extractPromoPill(item.promoDetails);
          const estimatedPrincipal = item.basePrice * 0.8;
          const monthlyKpr = calculateAnnuityMonthlyInstallment(
            estimatedPrincipal,
            lowestFixedRate,
            15
          );
          const areaValue = item.buildingArea ?? item.landArea ?? null;
          const hasSpecs =
            (item.bedrooms != null && item.bedrooms > 0) ||
            (item.bathrooms != null && item.bathrooms > 0) ||
            (item.floors != null && item.floors > 0) ||
            (areaValue != null && areaValue > 0);

          return (
            <article
              key={item.id}
              className="group flex w-[256px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_10px_28px_rgba(15,23,42,0.08)] sm:w-[264px] lg:w-[calc((100%-48px)/4)] xl:w-[calc((100%-64px)/5)]"
            >
              {/* Photo Header */}
              <div className="relative aspect-[16/11] w-full overflow-hidden bg-slate-100">
                <Link
                  href={`/projects/${item.projectId}`}
                  className="block h-full w-full"
                  aria-label={`${item.titleType} - ${item.projectName}`}
                >
                  {item.coverPhoto ? (
                    <Image
                      src={item.coverPhoto}
                      alt={`${item.projectName} - ${item.titleType}`}
                      fill
                      sizes="(max-width: 640px) 256px, (max-width: 1024px) 264px, (max-width: 1280px) 25vw, 20vw"
                      className="object-cover transition duration-300 group-hover:scale-[1.04]"
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-1 text-slate-400">
                      <Building2
                        className="h-7 w-7 opacity-60"
                        aria-hidden="true"
                      />
                      <span className="text-xs">Foto segera hadir</span>
                    </div>
                  )}
                </Link>

                {/* Top-Left Promo Badges */}
                <div className="pointer-events-none absolute top-2.5 left-2.5 flex flex-col items-start gap-1.5">
                  <span className="rounded-md bg-[#e02424] px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase shadow-xs">
                    Promo
                  </span>
                  {promoPill && (
                    <span className="rounded-md bg-white/95 px-2.5 py-0.5 text-[10px] font-bold text-[#c81e1e] shadow-xs backdrop-blur-xs">
                      {promoPill}
                    </span>
                  )}
                </div>

                {/* Top-Right Favorite Button */}
                <button
                  type="button"
                  onClick={() => toggleFavorite(item.id)}
                  aria-label={
                    isFav
                      ? `Hapus ${item.titleType} dari favorit`
                      : `Simpan ${item.titleType} ke favorit`
                  }
                  aria-pressed={isFav}
                  className="absolute top-2.5 right-2.5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/95 text-slate-500 shadow-xs backdrop-blur-xs transition hover:scale-105 hover:text-rose-500"
                >
                  <Heart
                    className={`h-4 w-4 ${
                      isFav ? "fill-rose-500 text-rose-500" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>
              </div>

              {/* Card Body */}
              <div className="flex flex-1 flex-col p-3.5">
                <Link
                  href={`/projects/${item.projectId}`}
                  className="no-underline"
                >
                  <h3 className="truncate text-[15px] font-bold text-[#0b1730] transition group-hover:text-[#0875ed]">
                    {item.titleType}
                  </h3>
                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    {item.location || item.projectName}
                  </p>
                </Link>

                {/* Promo Bonus Line */}
                <div className="mt-2.5 min-h-[34px]">
                  {item.promoDetails ? (
                    <p className="flex items-start gap-1.5 text-[11px] leading-snug font-medium text-amber-800">
                      <Gift
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500"
                        aria-hidden="true"
                      />
                      <span className="line-clamp-2">{item.promoDetails}</span>
                    </p>
                  ) : (
                    <p className="text-[11px] text-slate-400">
                      Penawaran terbatas bulan ini
                    </p>
                  )}
                </div>

                {/* Price + KPR Estimate */}
                <div className="mt-2.5">
                  <p className="text-[17px] leading-tight font-extrabold tracking-tight text-[#0b1730]">
                    {formatRupiah(item.basePrice)}
                  </p>
                  {monthlyKpr > 0 && (
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      KPR mulai {formatShortMonthlyRupiah(monthlyKpr)}
                    </p>
                  )}
                </div>

                {/* Spec Row */}
                {hasSpecs && (
                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-slate-600">
                    {item.bedrooms != null && item.bedrooms > 0 ? (
                      <span className="inline-flex items-center gap-1">
                        <BedDouble
                          className="h-3.5 w-3.5 text-slate-400"
                          aria-hidden="true"
                        />
                        {item.bedrooms} KT
                      </span>
                    ) : (
                      item.floors != null &&
                      item.floors > 0 && (
                        <span className="inline-flex items-center gap-1">
                          <Layers
                            className="h-3.5 w-3.5 text-slate-400"
                            aria-hidden="true"
                          />
                          {item.floors} Lantai
                        </span>
                      )
                    )}
                    {item.bathrooms != null && item.bathrooms > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <Bath
                          className="h-3.5 w-3.5 text-slate-400"
                          aria-hidden="true"
                        />
                        {item.bathrooms} KM
                      </span>
                    )}
                    {areaValue != null && areaValue > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <Maximize2
                          className="h-3 w-3 text-slate-400"
                          aria-hidden="true"
                        />
                        {formatAreaValue(areaValue)}
                      </span>
                    )}
                  </div>
                )}

                {/* CTA Button */}
                <div className="mt-auto pt-3.5">
                  <Link
                    href={`/projects/${item.projectId}`}
                    className="block w-full rounded-xl border border-slate-200 bg-white py-2 text-center text-xs font-bold text-[#0b1730] no-underline transition hover:border-[#0b1730] hover:bg-[#0b1730] hover:text-white"
                  >
                    Cek Detail
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

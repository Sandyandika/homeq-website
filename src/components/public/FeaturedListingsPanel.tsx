"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Bath,
  BedDouble,
  Building2,
  Grid2X2,
  Heart,
  Layers,
  List,
  MapPin,
  MessageCircle,
  Ruler,
  X,
  Zap,
} from "lucide-react";
import {
  buildWhatsappUrl,
  calculateAnnuityMonthlyInstallment,
  formatRupiah,
} from "@/lib/format";
import type { PublicListingFlat } from "./ToolPanelsSection";
import { useListingFavorites } from "./useListingFavorites";

interface FeaturedListingsPanelProps {
  items: PublicListingFlat[];
  lowestFixedRate: number;
  onClose: () => void;
}

type ListingSort = "recommendation" | "price-asc" | "price-desc";
type ListingView = "grid" | "list";

const CATEGORY_ORDER = ["APARTEMEN", "RUMAH", "RUKO", "VILLA", "KAVLING"];
const CATEGORY_LABELS: Record<string, string> = {
  APARTEMEN: "Apartemen",
  RUMAH: "Rumah",
  RUKO: "Ruko & SOHO",
  VILLA: "Villa",
  KAVLING: "Kavling",
};

function getCategoryKey(category: string): string {
  const normalized = category.trim().toUpperCase();
  return ["RUKO", "SOHO", "RUKO & SOHO"].includes(normalized)
    ? "RUKO"
    : normalized;
}

function formatArea(value: number): string {
  const formatted = Number.isInteger(value)
    ? String(value)
    : value.toFixed(1).replace(".", ",");
  return `${formatted} m²`;
}

function formatCompactRupiah(value: number): string {
  if (value >= 1_000_000_000) {
    return `Rp ${(value / 1_000_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} M`;
  }
  if (value >= 1_000_000) {
    return `Rp ${(value / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} Jt`;
  }
  return formatRupiah(value);
}

export function FeaturedListingsPanel({
  items,
  lowestFixedRate,
  onClose,
}: FeaturedListingsPanelProps) {
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [promoOnly, setPromoOnly] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState("ALL");
  const [sortBy, setSortBy] = useState<ListingSort>("recommendation");
  const [view, setView] = useState<ListingView>("grid");
  const [visibleCount, setVisibleCount] = useState(4);
  const { favorites, toggleFavorite } = useListingFavorites();

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) {
      const key = getCategoryKey(item.propertyCategory);
      if (key) counts.set(key, (counts.get(key) || 0) + 1);
    }

    return Array.from(counts, ([key, count]) => ({
      key,
      count,
      label:
        CATEGORY_LABELS[key] ||
        key.toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase()),
    })).sort((a, b) => {
      const aOrder = CATEGORY_ORDER.indexOf(a.key);
      const bOrder = CATEGORY_ORDER.indexOf(b.key);
      return (aOrder < 0 ? CATEGORY_ORDER.length : aOrder) -
        (bOrder < 0 ? CATEGORY_ORDER.length : bOrder);
    });
  }, [items]);

  const locations = useMemo(
    () =>
      Array.from(
        new Set(items.map((item) => item.location.trim()).filter(Boolean))
      ).sort((a, b) => a.localeCompare(b, "id")),
    [items]
  );

  const filteredItems = useMemo(() => {
    const matchingItems = items.filter((item) => {
      if (
        selectedCategory !== "ALL" &&
        getCategoryKey(item.propertyCategory) !== selectedCategory
      ) {
        return false;
      }
      if (promoOnly && !item.isPromo) return false;
      if (selectedLocation !== "ALL" && item.location !== selectedLocation) {
        return false;
      }
      return true;
    });

    if (sortBy === "price-asc") {
      return matchingItems.sort((a, b) => a.basePrice - b.basePrice);
    }
    if (sortBy === "price-desc") {
      return matchingItems.sort((a, b) => b.basePrice - a.basePrice);
    }
    return matchingItems;
  }, [items, promoOnly, selectedCategory, selectedLocation, sortBy]);

  useEffect(() => {
    setVisibleCount(4);
  }, [promoOnly, selectedCategory, selectedLocation, sortBy]);

  const visibleItems = filteredItems.slice(0, visibleCount);

  function resetFilters() {
    setSelectedCategory("ALL");
    setPromoOnly(false);
    setSelectedLocation("ALL");
    setSortBy("recommendation");
  }

  return (
    <div>
      <div className="mb-5 flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <div className="mb-1.5 flex items-center gap-2 text-[11px] font-bold tracking-[0.12em] text-[#3155a5] uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-[#3155a5]" />
            Times Property Select
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#0b1730] sm:text-[28px]">
              Listing Pilihan
            </h2>
            <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
              {items.length} Properti Unggulan
            </span>
          </div>
          <p className="mt-1.5 text-sm text-slate-500">
            Menampilkan listing terpublikasi dan tersedia sesuai pengaturan
            Admin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 xl:justify-end">
          <label htmlFor="featured-listings-sort" className="sr-only">
            Urutkan listing pilihan
          </label>
          <select
            id="featured-listings-sort"
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value as ListingSort)}
            className="h-9 cursor-pointer rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 outline-none focus:border-[#3155a5]"
          >
            <option value="recommendation">Urutkan: Rekomendasi</option>
            <option value="price-asc">Harga terendah</option>
            <option value="price-desc">Harga tertinggi</option>
          </select>

          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => setView("grid")}
              aria-label="Tampilkan listing dalam grid"
              aria-pressed={view === "grid"}
              className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-md transition ${
                view === "grid"
                  ? "bg-white text-[#3155a5] shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Grid2X2 className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setView("list")}
              aria-label="Tampilkan listing dalam daftar"
              aria-pressed={view === "list"}
              className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-md transition ${
                view === "list"
                  ? "bg-white text-[#3155a5] shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <List className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Tutup Panel
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1"
          aria-label="Filter kategori listing"
        >
          <button
            type="button"
            aria-pressed={selectedCategory === "ALL"}
            onClick={() => setSelectedCategory("ALL")}
            className={`shrink-0 cursor-pointer rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
              selectedCategory === "ALL"
                ? "border-[#3155a5] bg-[#3155a5] text-white"
                : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
            }`}
          >
            Semua Unit ({items.length})
          </button>
          {categories.map((category) => (
            <button
              key={category.key}
              type="button"
              aria-pressed={selectedCategory === category.key}
              onClick={() => setSelectedCategory(category.key)}
              className={`shrink-0 cursor-pointer rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
                selectedCategory === category.key
                  ? "border-[#3155a5] bg-[#3155a5] text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
              }`}
            >
              {category.label} ({category.count})
            </button>
          ))}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            aria-pressed={promoOnly}
            onClick={() => setPromoOnly((active) => !active)}
            className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition ${
              promoOnly
                ? "border-amber-300 bg-amber-100 text-amber-900"
                : "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
            }`}
          >
            <Zap className="h-3.5 w-3.5" aria-hidden="true" />
            Promo Aktif
          </button>

          <label className="flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-xs text-slate-600">
            <MapPin className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span className="sr-only">Lokasi</span>
            <select
              value={selectedLocation}
              onChange={(event) => setSelectedLocation(event.target.value)}
              aria-label="Filter lokasi listing pilihan"
              className="max-w-32 cursor-pointer bg-transparent pr-1 text-xs font-medium outline-none"
            >
              <option value="ALL">Semua Lokasi</option>
              {locations.map((location) => (
                <option key={location} value={location}>
                  {location}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {visibleItems.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <Building2
            className="mx-auto h-9 w-9 text-slate-300"
            aria-hidden="true"
          />
          <p className="mt-3 text-sm font-bold text-slate-800">
            Listing tidak ditemukan
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Coba ubah kategori, lokasi, atau filter promo.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 cursor-pointer rounded-lg bg-blue-50 px-3.5 py-2 text-xs font-bold text-[#3155a5] transition hover:bg-blue-100"
          >
            Reset Filter
          </button>
        </div>
      ) : (
        <div
          className={
            view === "grid"
              ? "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
              : "grid grid-cols-1 gap-4"
          }
        >
          {visibleItems.map((item) => {
            const isFavorite = favorites.includes(item.id);
            const monthlyEstimate =
              item.transactionType === "SALE"
                ? calculateAnnuityMonthlyInstallment(
                    item.basePrice * 0.8,
                    lowestFixedRate,
                    15
                  )
                : 0;
            const rentUnit =
              item.rentPeriod === "MONTHLY"
                ? "/ bln"
                : item.rentPeriod === "YEARLY"
                  ? "/ thn"
                  : "";
            const whatsappHref = item.agentWhatsappNumber
              ? buildWhatsappUrl(
                  item.agentWhatsappNumber,
                  `Halo, saya ingin bertanya tentang ${item.titleType} di ${item.projectName} (${item.listingCode}).`
                )
              : null;
            const categoryKey = getCategoryKey(item.propertyCategory);
            const categoryLabel =
              CATEGORY_LABELS[categoryKey] || item.propertyCategory;

            return (
              <article
                key={item.id}
                className={`group flex overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)] transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_10px_28px_rgba(15,23,42,0.09)] ${
                  view === "grid"
                    ? "flex-col"
                    : "flex-col md:flex-row"
                }`}
              >
                <div
                  className={`relative w-full overflow-hidden bg-slate-100 ${
                    view === "grid"
                      ? "aspect-[16/10]"
                      : "aspect-[16/10] md:aspect-auto md:min-h-[230px] md:w-[320px] md:shrink-0"
                  }`}
                >
                  <Link
                    href={`/projects/${item.projectId}`}
                    className="absolute inset-0"
                    aria-label={`Lihat ${item.titleType} di ${item.projectName}`}
                  >
                    {item.coverPhoto ? (
                      <Image
                        src={item.coverPhoto}
                        alt={`${item.projectName} — ${item.titleType}`}
                        fill
                        sizes={
                          view === "grid"
                            ? "(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw"
                            : "(max-width: 768px) 100vw, 320px"
                        }
                        className="object-cover transition duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <span className="flex h-full flex-col items-center justify-center gap-1 text-slate-400">
                        <Building2
                          className="h-8 w-8 opacity-60"
                          aria-hidden="true"
                        />
                        <span className="text-xs">Foto properti belum tersedia</span>
                      </span>
                    )}
                  </Link>

                  <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-1.5">
                    {item.isPromo && (
                      <span className="rounded-full bg-rose-50 px-2.5 py-1 text-[10px] font-bold text-rose-700 shadow-sm">
                        PROMO
                      </span>
                    )}
                    <span className="rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-semibold text-slate-700 shadow-sm backdrop-blur-xs">
                      {categoryLabel}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleFavorite(item.id)}
                    aria-label={
                      isFavorite
                        ? `Hapus ${item.titleType} dari favorit`
                        : `Simpan ${item.titleType} ke favorit`
                    }
                    aria-pressed={isFavorite}
                    className="absolute top-3 right-3 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/95 text-slate-500 shadow-sm backdrop-blur-xs transition hover:scale-105 hover:text-rose-500"
                  >
                    <Heart
                      className={`h-4 w-4 ${
                        isFavorite ? "fill-rose-500 text-rose-500" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {item.photoCount && item.photoCount > 0 && (
                    <span className="absolute right-3 bottom-3 rounded-full bg-slate-950/70 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur-xs">
                      1/{item.photoCount} foto
                    </span>
                  )}
                </div>

                <div className="flex min-w-0 flex-1 flex-col p-4">
                  <Link
                    href={`/projects/${item.projectId}`}
                    className="no-underline"
                  >
                    <h3 className="line-clamp-2 text-sm leading-snug font-bold text-slate-900 transition group-hover:text-[#3155a5] sm:text-[15px]">
                      {item.projectName} — {item.titleType}
                    </h3>
                  </Link>

                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                    <MapPin
                      className="h-3.5 w-3.5 shrink-0 text-rose-500"
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      {item.location}
                      {item.clusterName ? ` · ${item.clusterName}` : ""}
                    </span>
                  </p>

                  <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10px] font-medium text-slate-500">
                    {item.bedrooms != null && item.bedrooms > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <BedDouble className="h-3 w-3" aria-hidden="true" />
                        {item.bedrooms} KT
                      </span>
                    )}
                    {item.bathrooms != null && item.bathrooms > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <Bath className="h-3 w-3" aria-hidden="true" />
                        {item.bathrooms} KM
                      </span>
                    )}
                    {item.landArea != null && item.landArea > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <Ruler className="h-3 w-3" aria-hidden="true" />
                        LT {formatArea(item.landArea)}
                      </span>
                    )}
                    {item.buildingArea != null && item.buildingArea > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <Layers className="h-3 w-3" aria-hidden="true" />
                        LB {formatArea(item.buildingArea)}
                      </span>
                    )}
                    {item.floors != null && item.floors > 0 && (
                      <span>{item.floors} Lantai</span>
                    )}
                  </div>

                  <div className="mt-auto pt-3">
                    <p className="text-base font-extrabold tracking-tight text-[#3155a5]">
                      {formatRupiah(item.basePrice)}
                      {rentUnit && (
                        <span className="ml-1 text-xs font-medium text-slate-500">
                          {rentUnit}
                        </span>
                      )}
                    </p>
                    {monthlyEstimate > 0 && (
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        Cicilan est. ~{formatCompactRupiah(monthlyEstimate)}/bln
                      </p>
                    )}
                    {item.promoDetails && (
                      <p className="mt-2 flex min-h-8 items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[10px] leading-snug font-medium text-amber-900">
                        <Zap
                          className="h-3.5 w-3.5 shrink-0 text-amber-600"
                          aria-hidden="true"
                        />
                        <span className="line-clamp-2">{item.promoDetails}</span>
                      </p>
                    )}

                    <div className="mt-3 flex items-center gap-2">
                      <Link
                        href={`/projects/${item.projectId}`}
                        className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 no-underline transition hover:border-[#3155a5] hover:text-[#3155a5]"
                      >
                        Lihat Detail
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      {whatsappHref && (
                        <a
                          href={whatsappHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Hubungi agen untuk ${item.titleType} melalui WhatsApp`}
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-emerald-600 no-underline transition hover:border-emerald-500 hover:bg-emerald-50"
                        >
                          <MessageCircle
                            className="h-4 w-4"
                            aria-hidden="true"
                          />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="mt-5 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <p className="text-xs text-slate-500">
            Menampilkan {visibleItems.length} dari {filteredItems.length} properti
          </p>
          {filteredItems.length > 0 && (
            <div
              role="progressbar"
              aria-label="Progres listing yang ditampilkan"
              aria-valuemin={0}
              aria-valuemax={filteredItems.length}
              aria-valuenow={visibleItems.length}
              className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-200"
            >
              <div
                className="h-full rounded-full bg-[#3155a5] transition-[width]"
                style={{
                  width: `${(visibleItems.length / filteredItems.length) * 100}%`,
                }}
              />
            </div>
          )}
        </div>
        {visibleCount < filteredItems.length && (
          <button
            type="button"
            onClick={() => setVisibleCount((count) => count + 4)}
            className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Muat Lebih Banyak
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

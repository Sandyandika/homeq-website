"use client";

import Image from "next/image";
import {
  ArrowRight,
  Briefcase,
  Building2,
  Calculator,
  Home,
  MapPin,
  Search,
  Star,
} from "lucide-react";
import { getComplaintWhatsappHref } from "@/lib/format";
import type { SearchFiltersState } from "./SearchAndResultsSection";

interface HeroSectionProps {
  filters: SearchFiltersState;
  onChangeFilters: (next: SearchFiltersState) => void;
  onSearch: (override?: SearchFiltersState) => void;
  listingCount: number;
  featuredCount: number;
}

const QUICK_CATEGORIES = ["Rumah", "Apartemen", "Ruko", "Villa", "Kavling"];

export function HeroSection({
  filters,
  onChangeFilters,
  onSearch,
  listingCount,
  featuredCount,
}: HeroSectionProps) {
  const isSale = filters.transactionType === "SALE";

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSearch(filters);
    document.getElementById("search")?.scrollIntoView({ behavior: "smooth" });
  }

  function handleCategoryQuickSearch(category: string) {
    const next: SearchFiltersState = {
      ...filters,
      propertyCategory: filters.propertyCategory === category ? "" : category,
    };
    onChangeFilters(next);
    onSearch(next);
    document.getElementById("search")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <section className="relative overflow-hidden bg-transparent px-4 pt-8 pb-14 text-slate-900 sm:px-6 sm:pt-12 sm:pb-20 lg:pt-14 lg:pb-24">
      <div className="relative z-10 mx-auto grid max-w-[1320px] grid-cols-1 items-center gap-10 lg:grid-cols-[1.12fr_0.88fr] lg:gap-12">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-[#e6f4f1] px-3 py-1.5 text-[10px] font-bold tracking-[0.16em] text-[#247f75] uppercase sm:text-[11px]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#32a695]" />
            Times Property Indonesia
          </div>
          <h1 className="mt-4 max-w-3xl text-4xl leading-[1.06] font-extrabold tracking-tight text-[#111827] sm:text-5xl lg:text-[54px]">
            Temukan Hunian Impian dengan Proses Lebih{" "}
            <span className="text-[#1688a6]">Mudah</span>
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base lg:text-lg">
            Jelajahi pilihan rumah, apartemen, ruko, dan villa terkurasi lengkap
            dengan simulasi KPR serta pendampingan agen profesional.
          </p>

          <div className="mt-7 max-w-[720px] rounded-2xl border border-slate-200/90 bg-white p-3 shadow-[0_12px_36px_rgba(15,23,42,0.08)] sm:mt-8 sm:p-3.5">
            <div className="mb-2.5 flex items-center gap-1 border-b border-slate-100 px-1 pb-2.5">
              <button
                type="button"
                onClick={() =>
                  onChangeFilters({ ...filters, transactionType: "SALE" })
                }
                className={`cursor-pointer rounded-lg px-4 py-2 text-xs font-bold transition sm:text-sm ${
                  isSale
                    ? "bg-[#101828] text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-[#101828]"
                }`}
              >
                Dijual
              </button>
              <button
                type="button"
                onClick={() =>
                  onChangeFilters({ ...filters, transactionType: "RENT" })
                }
                className={`cursor-pointer rounded-lg px-4 py-2 text-xs font-bold transition sm:text-sm ${
                  !isSale
                    ? "bg-[#101828] text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-[#101828]"
                }`}
              >
                Disewa
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              role="search"
              aria-label="Pencarian properti utama"
              className="grid grid-cols-1 gap-1 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_minmax(0,0.8fr)_auto] xl:items-center xl:gap-0"
            >
              <div className="flex min-w-0 items-center gap-2.5 rounded-xl px-3 py-2.5 sm:col-span-2 xl:col-span-1 xl:rounded-none xl:border-r xl:border-slate-200">
                <Search
                  className="h-4 w-4 shrink-0 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={filters.q}
                  onChange={(e) =>
                    onChangeFilters({ ...filters, q: e.target.value })
                  }
                  placeholder="Nama proyek, cluster, atau kata kunci..."
                  className="min-w-0 flex-1 border-0 bg-transparent text-sm font-medium text-[#0b2058] outline-none placeholder:font-normal placeholder:text-slate-400"
                />
              </div>

              <div className="flex min-w-0 items-center gap-2.5 rounded-xl px-3 py-2.5 xl:rounded-none xl:border-r xl:border-slate-200">
                <MapPin
                  className="h-4 w-4 shrink-0 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={filters.location}
                  onChange={(e) =>
                    onChangeFilters({ ...filters, location: e.target.value })
                  }
                  placeholder="Kota atau daerah"
                  className="min-w-0 flex-1 border-0 bg-transparent text-sm font-medium text-[#0b2058] outline-none placeholder:font-normal placeholder:text-slate-400"
                />
              </div>

              <div className="flex min-w-0 items-center rounded-xl px-3 py-2.5 xl:rounded-none">
                <select
                  aria-label="Pilih tipe properti"
                  value={filters.propertyCategory}
                  onChange={(e) =>
                    onChangeFilters({
                      ...filters,
                      propertyCategory: e.target.value,
                    })
                  }
                  className="w-full cursor-pointer border-0 bg-transparent text-sm font-medium text-[#0b2058] outline-none"
                >
                  <option value="">Semua Tipe</option>
                  {QUICK_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#101828] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#26364d] sm:col-span-2 sm:justify-self-end xl:col-span-1 xl:ml-2"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                Cari Properti
              </button>
            </form>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs font-medium text-slate-500">
              Kategori populer:
            </span>
            {QUICK_CATEGORIES.map((category) => {
              const active = filters.propertyCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => handleCategoryQuickSearch(category)}
                  className={`cursor-pointer rounded-full border px-3 py-1.5 text-[11px] font-semibold transition ${
                    active
                      ? "border-[#101828] bg-[#101828] text-white"
                      : "border-slate-200 bg-white/80 text-slate-700 hover:border-slate-300 hover:bg-white"
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        <div className="relative min-h-[300px] sm:min-h-[420px] lg:min-h-[500px]">
          <div className="absolute inset-0 overflow-hidden rounded-[24px] border border-white bg-slate-200 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.28)]">
            <Image
              src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=2200&q=85"
              alt="Hunian modern HomeQ by Times Property"
              fill
              priority
              sizes="(max-width: 1023px) 100vw, 44vw"
              className="object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-slate-950/25 via-transparent to-slate-900/5"
            />
          </div>

          <div className="absolute left-3 top-5 inline-flex items-center gap-2.5 rounded-xl border border-white/70 bg-white/90 px-3 py-2.5 text-slate-900 shadow-lg backdrop-blur-sm sm:left-[-18px] sm:top-16 sm:px-4 sm:py-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-500">
              <Star className="h-4 w-4 fill-current" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-xs font-bold sm:text-sm">
                {featuredCount > 0
                  ? `${featuredCount.toLocaleString("id-ID")} Listing Pilihan`
                  : "Pilihan Properti HomeQ"}
              </span>
              <span className="block text-[10px] text-slate-500 sm:text-xs">
                Hunian pilihan untuk Anda
              </span>
            </span>
          </div>

          <div className="absolute right-3 top-4 rounded-lg border border-white/70 bg-white/90 px-3 py-1.5 text-[10px] font-semibold text-slate-700 shadow-sm backdrop-blur-sm sm:right-4 sm:top-5 sm:text-[11px]">
            HomeQ by Times Property
          </div>

          <div className="absolute right-0 top-1/2 inline-flex -translate-y-1/2 items-center gap-2 rounded-xl border border-white/70 bg-white/90 px-3 py-2.5 text-slate-900 shadow-lg backdrop-blur-sm sm:right-[-18px] sm:px-4 sm:py-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#e6f4f1] text-[#1688a6]">
              <Calculator className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-xs font-bold sm:text-sm">
                Simulasi KPR Instan
              </span>
              <span className="block text-[10px] text-slate-500 sm:text-xs">
                Perkirakan cicilan Anda
              </span>
            </span>
          </div>

          <div className="absolute bottom-4 left-3 inline-flex max-w-[calc(100%-1.5rem)] items-center gap-2.5 rounded-xl border border-white/70 bg-white/90 px-3 py-2.5 text-slate-900 shadow-lg backdrop-blur-sm sm:bottom-5 sm:left-5 sm:px-4 sm:py-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-cyan-50 text-cyan-700">
              <Building2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-xs font-bold sm:text-sm">
                {listingCount > 0
                  ? `${listingCount.toLocaleString("id-ID")} Pilihan Properti`
                  : "Pilihan Properti HomeQ"}
              </span>
              <span className="block text-[10px] text-slate-500 sm:text-xs">
                Dijual dan disewakan
              </span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

export function PartnerCtaSection() {
  const baseWa = getComplaintWhatsappHref().split("?")[0];
  const titipJualUrl = `${baseWa}?text=${encodeURIComponent(
    "Halo Times Property, saya ingin titip jual properti. Mohon informasi syarat dan prosesnya."
  )}`;
  const careerUrl = `${baseWa}?text=${encodeURIComponent(
    "Halo Times Property Indonesia, saya tertarik bergabung dan ingin mengetahui informasi karier atau menjadi agen."
  )}`;

  return (
    <section
      aria-label="Layanan Titip Jual dan Karier"
      className="mx-auto mt-14 max-w-[1320px] px-4 sm:px-6"
    >
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
          <div>
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#082c78]">
              <Home className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-xl font-extrabold text-[#0b2058]">
              Punya Properti untuk Dijual?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Titipkan rumah, apartemen, atau ruko Anda bersama tim marketing
              profesional Times Property untuk jangkauan pembeli yang lebih luas.
            </p>
          </div>
          <a
            href={titipJualUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex w-fit items-center gap-2 rounded-xl bg-[#082c78] px-5 py-2.5 text-sm font-bold text-white no-underline transition hover:bg-[#0d3b9c]"
          >
            Titip Jual Properti
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </article>

        <article className="flex flex-col justify-between rounded-2xl border border-[#082c78]/15 bg-[#082c78] p-6 text-white shadow-sm sm:p-7">
          <div>
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 text-cyan-300">
              <Briefcase className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-xl font-extrabold text-white">
              Ingin Berkarier di Times Property?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-blue-100/90">
              Bergabung menjadi agen properti, dapatkan bimbingan tim, akses
              proyek eksklusif, serta jenjang karier yang jelas.
            </p>
          </div>
          <a
            href={careerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex w-fit items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#082c78] no-underline transition hover:bg-blue-50"
          >
            Berkarier di Times
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </article>
      </div>
    </section>
  );
}

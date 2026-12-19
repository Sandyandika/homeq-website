"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  Building2,
  MapPin,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import { calculateAnnuityMonthlyInstallment, formatRupiah } from "@/lib/format";

export interface ProjectGroupCard {
  projectId: number;
  projectName: string;
  location: string;
  minPrice: number;
  maxPrice: number;
  unitCount: number;
  clusters: string[];
  hasPromo: boolean;
  coverPhoto: string | null;
}

export interface SearchFiltersState {
  q: string;
  transactionType: "SALE" | "RENT";
  location: string;
  propertyCategory: string;
  minBudget: string;
  maxBudget: string;
  paymentMethod: string;
  dpPercent: string;
  targetInstallment: string;
  tenorYears: string;
  rentPeriod: "" | "MONTHLY" | "YEARLY";
}

type SortKey = "default" | "price_asc" | "price_desc" | "promo";

interface SearchAndResultsSectionProps {
  filters: SearchFiltersState;
  onChangeFilters: (next: SearchFiltersState) => void;
  onSearch: (override?: SearchFiltersState) => void;
  projects: ProjectGroupCard[];
  loading: boolean;
  error: string | null;
  lowestFixedRate?: number;
}

export function SearchAndResultsSection({
  filters,
  onChangeFilters,
  onSearch,
  projects,
  loading,
  error,
  lowestFixedRate = 5.5,
}: SearchAndResultsSectionProps) {
  const isSale = filters.transactionType === "SALE";
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>("default");

  function updateField<K extends keyof SearchFiltersState>(
    key: K,
    value: SearchFiltersState[K]
  ) {
    onChangeFilters({ ...filters, [key]: value });
  }

  function resetFilters() {
    const cleared: SearchFiltersState = {
      q: "",
      transactionType: filters.transactionType,
      location: "",
      propertyCategory: "",
      minBudget: "",
      maxBudget: "",
      paymentMethod: "",
      dpPercent: "20",
      targetInstallment: "",
      tenorYears: "15",
      rentPeriod: "",
    };
    onChangeFilters(cleared);
    onSearch(cleared);
  }

  const sortedProjects = useMemo(() => {
    const list = [...projects];
    if (sortBy === "price_asc") {
      list.sort((a, b) => a.minPrice - b.minPrice);
    } else if (sortBy === "price_desc") {
      list.sort((a, b) => b.minPrice - a.minPrice);
    } else if (sortBy === "promo") {
      list.sort((a, b) => Number(b.hasPromo) - Number(a.hasPromo));
    }
    return list;
  }, [projects, sortBy]);

  const activeFilterCount = [
    filters.minBudget,
    filters.maxBudget,
    filters.paymentMethod,
    filters.targetInstallment,
    filters.rentPeriod,
  ].filter(Boolean).length;

  return (
    <section
      id="search"
      className="mx-auto mt-10 max-w-[1320px] px-4 sm:mt-14 sm:px-6"
      aria-labelledby="v19SearchTitle"
    >
      {/* Section Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-bold tracking-[0.2em] text-[#0875ed] uppercase">
            {isSale ? "Properti Dijual" : "Properti Disewa"}
          </p>
          <h2
            id="v19SearchTitle"
            className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#0b2058] sm:text-3xl"
          >
            Daftar Proyek Tersedia
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-medium text-slate-500">
            {loading ? "Memuat..." : `${sortedProjects.length} proyek ditemukan`}
          </span>

          <select
            aria-label="Urutkan proyek"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs outline-none focus:border-[#082c78]"
          >
            <option value="default">Urutkan: Paling Relevan</option>
            <option value="promo">Promo Dahulu</option>
            <option value="price_asc">Harga Terendah</option>
            <option value="price_desc">Harga Tertinggi</option>
          </select>

          <button
            type="button"
            onClick={() => setShowAdvanced((current) => !current)}
            aria-expanded={showAdvanced}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
              showAdvanced || activeFilterCount > 0
                ? "border-[#082c78] bg-[#082c78] text-white"
                : "border-slate-200 bg-white text-slate-700 shadow-xs hover:border-slate-300"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Filter lanjutan
            {activeFilterCount > 0 && (
              <span className="ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[10px] font-bold text-[#082c78]">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Collapsible Advanced Filters */}
      {showAdvanced && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onSearch(filters);
          }}
          className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#102b68]">
                Budget Minimum (Rp)
              </label>
              <input
                type="number"
                min={0}
                value={filters.minBudget}
                onChange={(e) => updateField("minBudget", e.target.value)}
                placeholder="Contoh: 500000000"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-[#082c78] focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#102b68]">
                Budget Maksimum (Rp)
              </label>
              <input
                type="number"
                min={0}
                value={filters.maxBudget}
                onChange={(e) => updateField("maxBudget", e.target.value)}
                placeholder="Contoh: 2000000000"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-[#082c78] focus:bg-white"
              />
            </div>

            {isSale ? (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#102b68]">
                    Metode Pembayaran
                  </label>
                  <select
                    value={filters.paymentMethod}
                    onChange={(e) => {
                      const paymentMethod = e.target.value;
                      onChangeFilters({
                        ...filters,
                        paymentMethod,
                        targetInstallment:
                          paymentMethod === "" || paymentMethod === "KPR"
                            ? filters.targetInstallment
                            : "",
                      });
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-[#082c78] focus:bg-white"
                  >
                    <option value="">Semua Metode</option>
                    <option value="KPR">KPR</option>
                    <option value="Cash">Cash</option>
                    <option value="Installment">Cicilan Bertahap</option>
                  </select>
                </div>

                {filters.paymentMethod === "KPR" ? (
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#102b68]">
                      Estimasi DP (%)
                    </label>
                    <select
                      value={filters.dpPercent}
                      onChange={(e) => updateField("dpPercent", e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-[#082c78] focus:bg-white"
                    >
                      <option value="10">10%</option>
                      <option value="20">20%</option>
                      <option value="30">30%</option>
                      <option value="40">40%</option>
                    </select>
                  </div>
                ) : (
                  <div className="flex items-end gap-2">
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Reset
                    </button>
                    <button
                      type="submit"
                      className="flex-1 cursor-pointer rounded-xl bg-[#082c78] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#0d3b9c]"
                    >
                      Terapkan Filter
                    </button>
                  </div>
                )}

                {filters.paymentMethod === "KPR" && (
                  <>
                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-[#102b68]">
                        Target Cicilan / Bulan (Rp)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={filters.targetInstallment}
                        onChange={(e) =>
                          updateField("targetInstallment", e.target.value)
                        }
                        placeholder="Opsional"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-[#082c78] focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-[#102b68]">
                        Tenor (Tahun)
                      </label>
                      <select
                        value={filters.tenorYears}
                        onChange={(e) =>
                          updateField("tenorYears", e.target.value)
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-[#082c78] focus:bg-white"
                      >
                        <option value="10">10 Tahun</option>
                        <option value="15">15 Tahun</option>
                        <option value="20">20 Tahun</option>
                        <option value="25">25 Tahun</option>
                      </select>
                    </div>
                    <div className="flex items-end gap-2 sm:col-span-2">
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        Reset
                      </button>
                      <button
                        type="submit"
                        className="cursor-pointer rounded-xl bg-[#082c78] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#0d3b9c]"
                      >
                        Terapkan Filter
                      </button>
                    </div>
                  </>
                )}
              </>
            ) : (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#102b68]">
                    Jangka Waktu Sewa
                  </label>
                  <select
                    value={filters.rentPeriod}
                    onChange={(e) =>
                      updateField(
                        "rentPeriod",
                        e.target.value as "" | "MONTHLY" | "YEARLY"
                      )
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-[#082c78] focus:bg-white"
                  >
                    <option value="">Bulanan &amp; Tahunan</option>
                    <option value="MONTHLY">Bulanan</option>
                    <option value="YEARLY">Tahunan</option>
                  </select>
                </div>
                <div className="flex items-end gap-2">
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Reset
                  </button>
                  <button
                    type="submit"
                    className="flex-1 cursor-pointer rounded-xl bg-[#082c78] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#0d3b9c]"
                  >
                    Terapkan Filter
                  </button>
                </div>
              </>
            )}
          </div>
        </form>
      )}

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          {error}
        </div>
      )}

      {/* Results Grid */}
      <div className="mt-7">
        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div
                key={idx}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
              >
                <div className="skeleton-shimmer aspect-[16/10] w-full" />
                <div className="space-y-3 p-5">
                  <div className="skeleton-shimmer h-3.5 w-28 rounded" />
                  <div className="skeleton-shimmer h-5 w-3/4 rounded" />
                  <div className="skeleton-shimmer h-3 w-1/2 rounded" />
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                    <div className="skeleton-shimmer h-5 w-32 rounded" />
                    <div className="skeleton-shimmer h-4 w-20 rounded" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : sortedProjects.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <Building2
              className="mx-auto h-10 w-10 text-slate-300"
              aria-hidden="true"
            />
            <p className="mt-3 text-base font-bold text-[#0b2058]">
              Belum ada proyek yang sesuai
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Coba ubah lokasi, tipe properti, atau rentang budget pencarian.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#082c78] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#0d3b9c]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Pencarian
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {sortedProjects.map((proj) => {
              const estMonthly = isSale
                ? calculateAnnuityMonthlyInstallment(
                    proj.minPrice * 0.8,
                    lowestFixedRate,
                    15
                  )
                : 0;

              return (
                <article
                  key={proj.projectId}
                  className="card-hover-lift group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm"
                >
                  <Link
                    href={`/projects/${proj.projectId}`}
                    aria-label={`Lihat detail ${proj.projectName}`}
                    className="relative block aspect-[16/10] w-full overflow-hidden bg-slate-100 no-underline"
                  >
                    {proj.coverPhoto ? (
                      <Image
                        src={proj.coverPhoto}
                        alt={proj.projectName}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center gap-1.5 text-slate-400">
                        <Building2 className="h-8 w-8 opacity-60" aria-hidden="true" />
                        <span className="text-xs font-medium">
                          Foto proyek segera hadir
                        </span>
                      </div>
                    )}

                    {/* Top Badges */}
                    <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                      {proj.hasPromo ? (
                        <span className="rounded-md bg-[#c91520] px-2.5 py-1 text-[11px] font-bold tracking-wide text-white shadow-sm">
                          Promo
                        </span>
                      ) : (
                        <span />
                      )}
                      <span className="rounded-md bg-slate-900/70 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
                        {proj.unitCount} tipe unit
                      </span>
                    </div>
                  </Link>

                  <div className="flex flex-1 flex-col p-5">
                    <p className="flex items-center gap-1 text-xs font-medium text-slate-500">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                      <span className="truncate">{proj.location}</span>
                    </p>

                    <h3 className="mt-1.5 line-clamp-1 text-lg font-extrabold text-[#0b2058]">
                      <Link
                        href={`/projects/${proj.projectId}`}
                        className="text-inherit no-underline transition hover:text-[#0875ed]"
                      >
                        {proj.projectName}
                      </Link>
                    </h3>

                    {proj.clusters.length > 0 && (
                      <p className="mt-1 line-clamp-1 text-xs text-slate-500">
                        Cluster: {proj.clusters.join(", ")}
                      </p>
                    )}

                    <div className="mt-auto pt-4">
                      <div className="flex items-end justify-between gap-3 border-t border-slate-100 pt-4">
                        <div className="min-w-0">
                          <p className="text-[11px] font-medium text-slate-500">
                            Mulai dari
                          </p>
                          <p className="mt-0.5 text-lg font-extrabold text-[#082c78]">
                            {formatRupiah(proj.minPrice)}
                          </p>
                          {isSale && estMonthly > 0 && (
                            <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                              Cicilan est.{" "}
                              <span className="font-semibold text-slate-700">
                                {formatRupiah(estMonthly)}/bln
                              </span>
                            </p>
                          )}
                        </div>

                        <Link
                          href={`/projects/${proj.projectId}`}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-[#082c78] no-underline transition hover:bg-[#082c78] hover:text-white"
                        >
                          Lihat unit
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

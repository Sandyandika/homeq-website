"use client";

import Link from "next/link";
import { useState } from "react";
import { MapPin, RotateCcw, Search, SlidersHorizontal, ArrowRight } from "lucide-react";
import { formatRupiah } from "@/lib/format";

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

interface SearchAndResultsSectionProps {
  filters: SearchFiltersState;
  onChangeFilters: (next: SearchFiltersState) => void;
  onSearch: () => void;
  projects: ProjectGroupCard[];
  loading: boolean;
  error: string | null;
}

export function SearchAndResultsSection({
  filters,
  onChangeFilters,
  onSearch,
  projects,
  loading,
  error,
}: SearchAndResultsSectionProps) {
  const isSale = filters.transactionType === "SALE";
  const [showAdvanced, setShowAdvanced] = useState(false);

  function updateField<K extends keyof SearchFiltersState>(
    key: K,
    value: SearchFiltersState[K]
  ) {
    onChangeFilters({ ...filters, [key]: value });
  }

  function resetFilters() {
    onChangeFilters({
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
    });
  }

  return (
    <section
      id="search"
      className="mx-auto mt-12 max-w-[1320px] px-4 sm:mt-16"
      aria-labelledby="v19SearchTitle"
    >
      <div className="border-t border-[#cfdaea] bg-white px-0 py-8 sm:px-1 sm:py-10">
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 text-xs font-semibold tracking-[0.18em] text-[#0875ed] uppercase">
              Temukan hunian
            </p>
            <h2
              id="v19SearchTitle"
              className="text-3xl font-bold tracking-tight text-[#0b2058] sm:text-[40px]"
            >
              Cari properti yang sesuai
            </h2>
          </div>

          <div className="inline-flex w-fit rounded-lg border border-[#cbd8ea] bg-[#f7f9fc] p-1" aria-label="Jenis transaksi">
            <button
              type="button"
              onClick={() => updateField("transactionType", "SALE")}
              className={`min-w-24 cursor-pointer rounded-md px-4 py-2 text-sm font-semibold transition ${
                isSale
                  ? "bg-[#082c78] text-white shadow-sm"
                  : "text-[#536681] hover:text-[#082c78]"
              }`}
            >
              Dijual
            </button>
            <button
              type="button"
              onClick={() => updateField("transactionType", "RENT")}
              className={`min-w-24 cursor-pointer rounded-md px-4 py-2 text-sm font-semibold transition ${
                !isSale
                  ? "bg-[#082c78] text-white shadow-sm"
                  : "text-[#536681] hover:text-[#082c78]"
              }`}
            >
              Disewa
            </button>
          </div>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            onSearch();
          }}
          role="search"
        >
          <div className="grid grid-cols-1 border-y border-[#dbe4f1] sm:grid-cols-2 lg:grid-cols-4">
            <div className="border-b border-[#dbe4f1] px-0 py-4 sm:border-r sm:px-5 lg:border-b-0 lg:first:pl-0">
              <label className="mb-2 block text-xs font-semibold text-[#697993]">
                Nama proyek atau cluster
              </label>
              <input
                type="search"
                value={filters.q}
                onChange={(e) => updateField("q", e.target.value)}
                placeholder="Contoh: Citra, BSD"
                className="w-full border-0 bg-transparent py-1 text-[15px] font-medium text-[#102b68] outline-none placeholder:font-normal placeholder:text-[#9aa7ba]"
              />
            </div>

            <div className="border-b border-[#dbe4f1] px-0 py-4 sm:border-r-0 sm:px-5 lg:border-r lg:border-b-0">
              <label className="mb-2 block text-xs font-semibold text-[#697993]">
                Lokasi
              </label>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-[#7d8da5]" aria-hidden="true" />
                <input
                  type="text"
                  value={filters.location}
                  onChange={(e) => updateField("location", e.target.value)}
                  placeholder="Kota atau daerah"
                  className="min-w-0 flex-1 border-0 bg-transparent py-1 text-[15px] font-medium text-[#102b68] outline-none placeholder:font-normal placeholder:text-[#9aa7ba]"
                />
              </div>
            </div>

            <div className="border-b border-[#dbe4f1] px-0 py-4 sm:border-r sm:px-5 lg:border-b-0">
              <label className="mb-2 block text-xs font-semibold text-[#697993]">
                Tipe properti
              </label>
              <select
                value={filters.propertyCategory}
                onChange={(e) => updateField("propertyCategory", e.target.value)}
                className="w-full border-0 bg-transparent py-1 text-[15px] font-medium text-[#102b68] outline-none"
              >
                <option value="">Semua tipe</option>
                <option value="Rumah">Rumah</option>
                <option value="Apartemen">Apartemen</option>
                <option value="Ruko">Ruko</option>
                <option value="Villa">Villa</option>
                <option value="Kavling">Kavling</option>
              </select>
            </div>

            <div className="px-0 py-4 sm:px-5 sm:last:pr-0">
              <label className="mb-2 block text-xs font-semibold text-[#697993]">
                Rentang budget
              </label>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-[#697993]">Rp</span>
                <input
                  type="number"
                  min={0}
                  aria-label="Budget minimum"
                  value={filters.minBudget}
                  onChange={(e) => updateField("minBudget", e.target.value)}
                  placeholder="Min"
                  className="min-w-0 w-1/2 border-0 bg-transparent py-1 text-[15px] font-medium text-[#102b68] outline-none placeholder:font-normal placeholder:text-[#9aa7ba]"
                />
                <span className="text-sm text-[#697993]">–</span>
                <input
                  type="number"
                  min={0}
                  aria-label="Budget maksimum"
                  value={filters.maxBudget}
                  onChange={(e) => updateField("maxBudget", e.target.value)}
                  placeholder="Maks"
                  className="min-w-0 w-1/2 border-0 bg-transparent py-1 text-[15px] font-medium text-[#102b68] outline-none placeholder:font-normal placeholder:text-[#9aa7ba]"
                />
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              {["Rumah", "Apartemen", "Ruko", "Villa"].map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() =>
                    updateField(
                      "propertyCategory",
                      filters.propertyCategory === category ? "" : category
                    )
                  }
                  className={`cursor-pointer rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
                    filters.propertyCategory === category
                      ? "border-[#082c78] bg-[#082c78] text-white"
                      : "border-[#d5dfed] bg-white text-[#526681] hover:border-[#9db1ca]"
                  }`}
                >
                  {category}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setShowAdvanced((current) => !current)}
                aria-expanded={showAdvanced}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#d5dfed] bg-white px-3.5 py-2 text-xs font-semibold text-[#526681] hover:border-[#9db1ca]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                Filter lainnya
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex cursor-pointer items-center justify-center gap-2 px-3 py-3 text-sm font-semibold text-[#65758e] transition hover:text-[#082c78]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Reset
              </button>
              <button
                type="submit"
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#082c78] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0b367f]"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                Cari properti
              </button>
            </div>
          </div>

          {showAdvanced && (
            <div className="mt-5 border-t border-[#e1e7f0] pt-5">
              {isSale ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#102b68]">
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
                      className="w-full rounded-lg border border-[#c8d8f1] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0878d7]"
                    >
                      <option value="">Semua Metode</option>
                      <option value="KPR">KPR</option>
                      <option value="Cash">Cash</option>
                      <option value="Installment">Cicilan Bertahap</option>
                    </select>
                  </div>

                  {filters.paymentMethod === "KPR" && (
                    <div>
                      <label className="mb-1 block text-xs font-bold text-[#102b68]">
                        Estimasi DP (%)
                      </label>
                      <select
                        value={filters.dpPercent}
                        onChange={(e) =>
                          updateField("dpPercent", e.target.value)
                        }
                        className="w-full rounded-lg border border-[#c8d8f1] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0878d7]"
                      >
                        <option value="10">10%</option>
                        <option value="20">20%</option>
                        <option value="30">30%</option>
                        <option value="40">40%</option>
                      </select>
                    </div>
                  )}

                  {filters.paymentMethod === "KPR" && (
                    <div>
                      <label className="mb-1 block text-xs font-bold text-[#102b68]">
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
                        className="w-full rounded-lg border border-[#c8d8f1] px-3 py-2.5 text-sm outline-none focus:border-[#0878d7]"
                      />
                      <p className="mt-1 text-[11px] leading-relaxed text-[#697993]">
                        Estimasi anuitas memakai bunga fixed terendah dari
                        program aktif, diasumsikan berlaku sepanjang tenor.
                      </p>
                    </div>
                  )}

                  {filters.paymentMethod === "KPR" && (
                    <div>
                      <label className="mb-1 block text-xs font-bold text-[#102b68]">
                        Tenor (Tahun)
                      </label>
                      <select
                        value={filters.tenorYears}
                        onChange={(e) =>
                          updateField("tenorYears", e.target.value)
                        }
                        className="w-full rounded-lg border border-[#c8d8f1] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0878d7]"
                      >
                        <option value="10">10 Tahun</option>
                        <option value="15">15 Tahun</option>
                        <option value="20">20 Tahun</option>
                        <option value="25">25 Tahun</option>
                      </select>
                    </div>
                  )}
                </div>
              ) : (
                <div className="max-w-xs">
                  <label className="mb-1 block text-xs font-bold text-[#102b68]">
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
                    className="w-full rounded-lg border border-[#c8d8f1] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0878d7]"
                  >
                    <option value="">Bulanan & Tahunan</option>
                    <option value="MONTHLY">Bulanan</option>
                    <option value="YEARLY">Tahunan</option>
                  </select>
                </div>
              )}
            </div>
          )}
        </form>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {error}
          </div>
        )}

        {/* Hasil Pengelompokan Proyek (1 Kartu per Proyek) */}
        <div className="mt-10 border-t border-[#dbe4f1] pt-7">
          <div className="mb-5 flex items-end justify-between">
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-[#0875ed] uppercase">
                Hasil pencarian
              </p>
              <h3 className="mt-1 text-xl font-bold text-[#0b2058]">
                Daftar proyek tersedia
              </h3>
            </div>
            <span className="text-sm text-[#718098]">
              {projects.length} proyek
            </span>
          </div>

          {loading ? (
            <div className="border-y border-[#e1e7f0] py-12 text-center text-sm text-[#687b99]">
              Memuat daftar proyek properti...
            </div>
          ) : projects.length === 0 ? (
            <div className="border-y border-[#e1e7f0] py-12 text-center">
              <p className="text-sm font-semibold text-[#394b66]">
                Belum ada proyek yang sesuai
              </p>
              <p className="mt-1 text-xs text-[#7b899e]">
                Coba ubah lokasi, tipe properti, atau budget pencarian.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {projects.map((proj) => (
                <article
                  key={proj.projectId}
                  className="group flex flex-col border-b border-[#dfe6ef] pb-5"
                >
                  <Link
                    href={`/projects/${proj.projectId}`}
                    aria-label={`Lihat detail ${proj.projectName}`}
                    className="relative block h-52 w-full overflow-hidden rounded-lg bg-[#edf3fa] no-underline"
                  >
                    {proj.coverPhoto ? (
                      <img
                        src={proj.coverPhoto}
                        alt={proj.projectName}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-sm text-[#7b899e]">
                        Foto proyek segera hadir
                      </div>
                    )}
                    {proj.hasPromo && (
                      <span className="absolute top-3 left-3 rounded-md bg-[#b71d25] px-2.5 py-1 text-[11px] font-bold text-white">
                        Promo
                      </span>
                    )}
                  </Link>

                  <div className="flex flex-1 flex-col pt-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="flex items-center gap-1 text-xs font-medium text-[#687993]">
                          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                          {proj.location}
                        </p>
                        <h4 className="mt-1.5 text-lg font-bold leading-snug text-[#0b2058]">
                          {proj.projectName}
                        </h4>
                      </div>
                      <span className="shrink-0 text-right text-xs text-[#687993]">
                        {proj.unitCount} tipe
                      </span>
                    </div>

                    {proj.clusters.length > 0 && (
                      <p className="mt-2 line-clamp-1 text-xs text-[#7b899e]">
                        {proj.clusters.join(" · ")}
                      </p>
                    )}

                    <div className="mt-4 flex items-end justify-between gap-3">
                      <div>
                        <p className="text-[11px] text-[#7b899e]">Mulai dari</p>
                        <p className="mt-0.5 text-base font-bold text-[#082c78]">
                          {formatRupiah(proj.minPrice)}
                        </p>
                      </div>
                      <Link
                        href={`/projects/${proj.projectId}`}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0875ed] no-underline transition group-hover:text-[#082c78]"
                      >
                        Lihat unit
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

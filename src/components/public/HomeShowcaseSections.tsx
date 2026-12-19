"use client";

import Image from "next/image";
import {
  ArrowRight,
  Building2,
  Home,
  Landmark,
  ShieldCheck,
  Users,
} from "lucide-react";
import type { BankProgramItem } from "./ToolPanelsSection";

function formatRateId(rate: number): string {
  return `${rate.toLocaleString("id-ID", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}%`;
}

function getBankLogoPath(bankName: string): string | null {
  const upper = bankName.toUpperCase();
  if (upper.includes("BCA") || upper.includes("CENTRAL ASIA")) {
    return "/banks/bca.svg";
  }
  if (upper.includes("BRI") || upper.includes("RAKYAT INDONESIA")) {
    return "/banks/bri.svg";
  }
  if (upper.includes("MANDIRI")) return "/banks/mandiri.svg";
  if (upper.includes("BNI") || upper.includes("NEGARA INDONESIA")) {
    return "/banks/bni.svg";
  }
  if (upper.includes("BTN") || upper.includes("TABUNGAN NEGARA")) {
    return "/banks/btn.svg";
  }
  return null;
}

interface TrustStatsSectionProps {
  projectCount: number;
  listingCount: number;
  bankCount: number;
  agentCount: number;
}

export function TrustStatsSection({
  projectCount,
  listingCount,
  bankCount,
  agentCount,
}: TrustStatsSectionProps) {
  const stats = [
    {
      label: "Proyek Aktif",
      value: projectCount > 0 ? `${projectCount}+` : "—",
      hint: "Kawasan pilihan terverifikasi",
      icon: Building2,
    },
    {
      label: "Unit Tersedia",
      value: listingCount > 0 ? `${listingCount}+` : "—",
      hint: "Siap huni & dijual / disewa",
      icon: Home,
    },
    {
      label: "Program Bank KPR",
      value: bankCount > 0 ? `${bankCount}` : "—",
      hint: "Suku bunga transparan",
      icon: Landmark,
    },
    {
      label: "Agen Profesional",
      value: agentCount > 0 ? `${agentCount}+` : "—",
      hint: "Siap mendampingi Anda",
      icon: Users,
    },
  ];

  return (
    <section
      aria-label="Ringkasan HomeQ"
      className="relative z-20 mx-auto -mt-6 max-w-[1320px] px-4 sm:px-6"
    >
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 shadow-[0_12px_36px_-18px_rgba(8,44,120,0.18)] lg:grid-cols-4">
        {stats.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="flex items-center gap-3.5 bg-white px-4 py-4 sm:px-6 sm:py-5"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#082c78] sm:h-11 sm:w-11">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-lg font-extrabold leading-tight text-[#082c78] sm:text-2xl">
                  {item.value}
                </p>
                <p className="truncate text-xs font-semibold text-slate-700">
                  {item.label}
                </p>
                <p className="hidden truncate text-[11px] text-slate-500 sm:block">
                  {item.hint}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

interface BankPartnersSectionProps {
  bankPrograms: BankProgramItem[];
  onOpenKprCalculator: () => void;
}

export function BankPartnersSection({
  bankPrograms,
  onOpenKprCalculator,
}: BankPartnersSectionProps) {
  if (bankPrograms.length === 0) return null;

  const visiblePrograms = [...bankPrograms]
    .sort((a, b) => a.fixedRatePercent - b.fixedRatePercent)
    .slice(0, 6);

  return (
    <section
      aria-labelledby="bank-partners-title"
      className="mx-auto mt-16 max-w-[1320px] px-4 sm:px-6"
    >
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-4 pb-6 sm:flex-row sm:items-end">
        <div>
          <h2
            id="bank-partners-title"
            className="text-2xl font-extrabold tracking-tight text-[#0b2058] sm:text-3xl"
          >
            Suku bunga KPR bank rekanan
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
            Bandingkan penawaran bunga fixed terbaru dan hitung estimasi cicilan
            bulanan Anda secara langsung.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenKprCalculator}
          className="inline-flex shrink-0 cursor-pointer items-center gap-2 self-start rounded-xl bg-[#082c78] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#0d3b9c] sm:self-auto"
        >
          Buka kalkulator KPR
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Desktop Column Headers */}
      <div className="hidden border-t border-slate-200 px-2 py-3 text-[11px] font-bold tracking-[0.12em] text-slate-400 uppercase md:grid md:grid-cols-[1.6fr_0.75fr_0.65fr_auto] md:items-center md:gap-6">
        <span>Bank &amp; Program</span>
        <span>Bunga Fixed</span>
        <span>Tenor</span>
        <span className="w-28 text-right">Aksi</span>
      </div>

      {/* Comparison Rows (no boxes-inside-boxes, no orphan cards) */}
      <div className="divide-y divide-slate-200 border-y border-slate-200 bg-white">
        {visiblePrograms.map((program) => (
          <div
            key={program.id}
            onClick={onOpenKprCalculator}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onOpenKprCalculator();
              }
            }}
            className="group grid cursor-pointer grid-cols-1 gap-4 px-2 py-5 transition hover:bg-slate-50/90 md:grid-cols-[1.6fr_0.75fr_0.65fr_auto] md:items-center md:gap-6"
          >
            {/* Bank & Full Program Name */}
            <div className="flex items-start gap-4 md:items-center">
              {getBankLogoPath(program.bankName) ? (
                <div className="flex h-11 w-[92px] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white px-2 py-1 shadow-2xs">
                  <Image
                    src={getBankLogoPath(program.bankName)!}
                    alt={`Logo Bank ${program.bankName}`}
                    width={92}
                    height={32}
                    className="h-7 w-auto max-w-full object-contain"
                  />
                </div>
              ) : (
                <span className="flex h-11 w-[92px] shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-2 text-xs font-black tracking-wide text-[#082c78]">
                  {program.bankName}
                </span>
              )}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-bold leading-snug text-[#0b2058] sm:text-[15px]">
                    {program.programName}
                  </h3>
                  {program.projectScope === "SPECIAL" && (
                    <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-[#082c78]">
                      Developer rekanan
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  Floating est. {formatRateId(program.floatingRatePercent)}/thn
                  setelah masa fixed
                </p>
              </div>
            </div>

            {/* Fixed Rate & Tenor (side-by-side on mobile) */}
            <div className="flex items-baseline justify-between gap-6 pl-[108px] md:contents md:pl-0">
              <div>
                <p className="text-[11px] font-medium text-slate-400 md:hidden">
                  Bunga Fixed
                </p>
                <p className="text-xl font-extrabold tabular-nums text-[#082c78]">
                  {formatRateId(program.fixedRatePercent)}
                  <span className="ml-1.5 text-xs font-medium text-slate-500">
                    / {program.fixedYears} thn
                  </span>
                </p>
              </div>

              <div className="text-right md:text-left">
                <p className="text-[11px] font-medium text-slate-400 md:hidden">
                  Tenor
                </p>
                <p className="text-sm font-semibold tabular-nums text-slate-700">
                  {program.minTenorYears}–{program.maxTenorYears} thn
                </p>
              </div>
            </div>

            {/* Action */}
            <div className="hidden w-28 justify-end md:flex">
              <span className="inline-flex items-center gap-1 text-sm font-bold text-[#082c78] transition group-hover:translate-x-0.5 group-hover:text-[#0875ed]">
                Simulasikan
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
          </div>
        ))}
      </div>

      <p className="mt-4 flex items-center gap-1.5 text-xs text-slate-500">
        <ShieldCheck
          className="h-4 w-4 shrink-0 text-emerald-600"
          aria-hidden="true"
        />
        Suku bunga bersifat indikatif dan dapat berubah mengikuti kebijakan
        masing-masing bank.
      </p>
    </section>
  );
}

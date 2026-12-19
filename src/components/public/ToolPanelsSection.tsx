"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import type { PublicToolTab } from "./PublicHeader";
import {
  buildWhatsappUrl,
  calculateAnnuityMonthlyInstallment,
  formatRupiah,
  getComplaintWhatsappHref,
} from "@/lib/format";
import { FeaturedListingsPanel } from "./FeaturedListingsPanel";

export interface PublicListingFlat {
  id: number;
  listingCode: string;
  projectId: number;
  projectName: string;
  location: string;
  clusterName: string | null;
  titleType: string;
  propertyCategory: string;
  transactionType: string;
  basePrice: number;
  isPromo: boolean;
  promoDetails: string | null;
  isFeatured: boolean;
  coverPhoto: string | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  floors?: number | null;
  landArea?: number | null;
  buildingArea?: number | null;
  rentPeriod?: string | null;
  photoCount?: number;
  agentWhatsappNumber?: string | null;
}

export interface BankProgramItem {
  id: number;
  bankName: string;
  programName: string;
  projectScope: "GENERAL" | "SPECIAL";
  fixedRatePercent: number;
  fixedYears: number;
  floatingRatePercent: number;
  minTenorYears: number;
  maxTenorYears: number;
}

export interface MarketingAgentItem {
  id: number;
  agentCode: string;
  fullName: string;
  teamName: string;
  whatsappNumber: string;
  photoUrl: string | null;
}

interface ToolPanelsSectionProps {
  activeTab: PublicToolTab;
  onClose: () => void;
  hotDeals: PublicListingFlat[];
  featuredListings: PublicListingFlat[];
  bankPrograms: BankProgramItem[];
  agents: MarketingAgentItem[];
  lowestFixedRate: number;
}

export function ToolPanelsSection({
  activeTab,
  onClose,
  hotDeals,
  featuredListings,
  bankPrograms,
  agents,
  lowestFixedRate,
}: ToolPanelsSectionProps) {
  // State Simulasi KPR
  const uniqueBanks = useMemo(
    () => Array.from(new Set(bankPrograms.map((b) => b.bankName))),
    [bankPrograms]
  );
  const [selectedBank, setSelectedBank] = useState<string>("");
  const [projectGroup, setProjectGroup] = useState<"GENERAL" | "SPECIAL">(
    "GENERAL"
  );
  const [selectedProgramId, setSelectedProgramId] = useState<number | "">("");
  const [kprPrice, setKprPrice] = useState<number>(1250000000);
  const [kprDpPercent, setKprDpPercent] = useState<number>(30);
  const [kprTenor, setKprTenor] = useState<number>(15);
  const [kprCalculated, setKprCalculated] = useState<{
    principal: number;
    dpAmount: number;
    monthly: number;
    program: BankProgramItem;
  } | null>(null);

  // Modal Lead KPR
  const [showLeadModal, setShowLeadModal] = useState(false);
  const [leadName, setLeadName] = useState("");
  const [leadPhone, setLeadPhone] = useState("");
  const [leadConsent, setLeadConsent] = useState(false);
  const [leadStatus, setLeadStatus] = useState<string | null>(null);

  // State Kalkulator DP
  const [dpCalcPrice, setDpCalcPrice] = useState<number>(1250000000);
  const [dpCalcPercent, setDpCalcPercent] = useState<number>(30);

  if (activeTab === "none") return null;

  const filteredPrograms = bankPrograms.filter((p) => {
    if (p.bankName !== selectedBank) return false;
    if (projectGroup === "GENERAL") return p.projectScope === "GENERAL";
    return true;
  });

  const activeProgram =
    filteredPrograms.find((p) => p.id === selectedProgramId) ||
    filteredPrograms[0] ||
    null;

  async function handleCalculateKpr() {
    if (!activeProgram || kprPrice <= 0) return;
    const dpAmount = Math.round((kprPrice * kprDpPercent) / 100);
    const principal = Math.max(0, kprPrice - dpAmount);
    const monthly = calculateAnnuityMonthlyInstallment(
      principal,
      activeProgram.fixedRatePercent,
      kprTenor
    );
    setKprCalculated({ principal, dpAmount, monthly, program: activeProgram });

    // Catat simulasi KPR ke database untuk Insight KPR Admin
    try {
      await fetch("/api/public/kpr-simulations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bankProgramId: activeProgram.id,
          propertyPrice: kprPrice,
          dpAmount,
          tenorYears: kprTenor,
        }),
      });
    } catch {
      // Abaikan error logging non-blokir
    }
  }

  async function handleSubmitLead(e: React.FormEvent) {
    e.preventDefault();
    if (!activeProgram || !leadConsent) return;
    setLeadStatus("Menyimpan permintaan...");
    const dpAmount = Math.round((kprPrice * kprDpPercent) / 100);

    try {
      await fetch("/api/public/kpr-simulations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bankProgramId: activeProgram.id,
          propertyPrice: kprPrice,
          dpAmount,
          tenorYears: kprTenor,
          leadName,
          leadPhone,
          leadConsent: true,
        }),
      });
    } catch {
      // Tetap lanjut buka WA
    }

    const baseWa = getComplaintWhatsappHref().split("?")[0];
    const msg = `Halo HomeQ, saya ${leadName} (${leadPhone}) ingin konsultasi KPR ${activeProgram.bankName} - ${activeProgram.programName} untuk harga ${formatRupiah(kprPrice)}, DP ${kprDpPercent}%, tenor ${kprTenor} tahun.`;
    window.open(`${baseWa}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
    setLeadStatus("Permintaan tercatat. WhatsApp dibuka.");
    setShowLeadModal(false);
  }

  const dpNominal = Math.round((dpCalcPrice * dpCalcPercent) / 100);
  const dpPlafon = Math.max(0, dpCalcPrice - dpNominal);

  return (
    <section id="tool-panel" className="mx-auto mt-6 max-w-[1320px] scroll-mt-4 px-4">
      <div className="rounded-2xl border border-[#d9e5f5] bg-white p-6 shadow-sm sm:p-8">
        {activeTab !== "featured" && (
          <div className="mb-4 flex items-center justify-between">
            <span className="text-[11px] font-extrabold tracking-[2px] text-[#0875ed] uppercase">
              {activeTab === "hotDeals" && "🔥 PROMO PILIHAN"}
              {activeTab === "kpr" && "PERENCANAAN PEMBELIAN"}
              {activeTab === "dp" && "RENCANAKAN UANG MUKA"}
              {activeTab === "marketing" && "KONSULTASI LANGSUNG"}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-lg bg-[#e4f2ff] px-3 py-1.5 text-xs font-bold text-[#10449a] hover:brightness-95"
            >
              Tutup Panel ✕
            </button>
          </div>
        )}

        {activeTab === "featured" && (
          <FeaturedListingsPanel
            items={featuredListings}
            lowestFixedRate={lowestFixedRate}
            onClose={onClose}
          />
        )}

        {/* Panel Hot Deals */}
        {activeTab === "hotDeals" && (
          <div>
            <h2 className="text-2xl font-extrabold text-[#0b2058]">
              Hot Deals — Semua Listing Promo
            </h2>
            <p className="mt-1 mb-5 text-sm text-[#526b8e]">
              Menampilkan listing terpublikasi dan tersedia sesuai pengaturan
              Admin.
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {hotDeals.map((item) => (
                  <Link
                    key={item.id}
                    href={`/projects/${item.projectId}`}
                    className="flex flex-col overflow-hidden rounded-xl border border-[#dce7f7] bg-white no-underline shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div className="h-44 bg-[#eaf2ff]">
                      {item.coverPhoto ? (
                        <img
                          src={item.coverPhoto}
                          alt={item.titleType}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs font-bold text-[#617795]">
                          Foto Properti
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      {item.isPromo && (
                        <span className="mb-2 inline-block rounded-full bg-[#ffe7eb] px-2.5 py-0.5 text-[10px] font-black text-[#b4233b]">
                          PROMO
                        </span>
                      )}
                      <h3 className="text-base font-extrabold text-[#0b2058]">
                        {item.projectName} — {item.titleType}
                      </h3>
                      <p className="mt-1 text-xs text-[#687b99]">
                        📍 {item.location}
                        {item.clusterName ? ` • ${item.clusterName}` : ""}
                      </p>
                      <p className="mt-2 text-lg font-extrabold text-[#0647d9]">
                        {formatRupiah(item.basePrice)}
                      </p>
                      {item.promoDetails && (
                        <p className="mt-2 rounded-lg border border-[#f1c45b] bg-[#fff8e5] p-2 text-xs font-semibold text-[#54251e]">
                          {item.promoDetails}
                        </p>
                      )}
                    </div>
                  </Link>
                ))}
              {hotDeals.length === 0 && (
                <p className="col-span-full text-sm text-[#687b99]">
                  Belum ada listing pada kategori ini.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Panel Simulasi KPR (Anuitas) */}
        {activeTab === "kpr" && (
          <div id="kpr">
            <h2 className="text-2xl font-extrabold text-[#0b2058]">
              Simulasi KPR
            </h2>
            <p className="mt-1 mb-5 text-sm text-[#526b8e]">
              Pilih bank terlebih dahulu untuk melihat program bunga dan
              menghitung estimasi cicilan (metode anuitas).
            </p>

            {!selectedBank ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {uniqueBanks.map((bank) => (
                  <button
                    key={bank}
                    type="button"
                    onClick={() => setSelectedBank(bank)}
                    className="flex cursor-pointer items-center justify-between rounded-xl border border-[#cfe1fa] bg-[#f5f9ff] p-4 text-left transition hover:border-[#0878ed] hover:bg-[#e8f4ff]"
                  >
                    <div>
                      <strong className="block text-base font-extrabold text-[#0b2058]">
                        Bank {bank}
                      </strong>
                      <small className="text-xs text-[#526b8e]">
                        Pilih untuk simulasi KPR
                      </small>
                    </div>
                    <span className="text-xl font-bold text-[#0647d9]">›</span>
                  </button>
                ))}
              </div>
            ) : (
              <div>
                <div className="mb-4 flex items-center justify-between rounded-xl bg-[#eef6ff] px-4 py-3">
                  <strong className="text-sm font-extrabold text-[#0b2058]">
                    Simulasi KPR Bank {selectedBank}
                  </strong>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBank("");
                      setKprCalculated(null);
                    }}
                    className="cursor-pointer rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[#10449a]"
                  >
                    Ganti Bank
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#102b68]">
                      Kelompok Proyek
                    </label>
                    <select
                      value={projectGroup}
                      onChange={(e) =>
                        setProjectGroup(e.target.value as "GENERAL" | "SPECIAL")
                      }
                      className="w-full rounded-lg border border-[#c8d8f1] bg-white px-3 py-2.5 text-sm"
                    >
                      <option value="GENERAL">Proyek Umum / Lainnya</option>
                      <option value="SPECIAL">
                        Ciputra, Agung Sedayu, atau Podomoro
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#102b68]">
                      Program Bunga
                    </label>
                    <select
                      value={activeProgram?.id ?? ""}
                      onChange={(e) =>
                        setSelectedProgramId(Number(e.target.value))
                      }
                      className="w-full rounded-lg border border-[#c8d8f1] bg-white px-3 py-2.5 text-sm"
                    >
                      {filteredPrograms.map((prog) => (
                        <option key={prog.id} value={prog.id}>
                          {prog.programName} ({prog.fixedRatePercent}% fix{" "}
                          {prog.fixedYears} thn)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#102b68]">
                      Harga Properti (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={kprPrice}
                      onChange={(e) => setKprPrice(Number(e.target.value))}
                      className="w-full rounded-lg border border-[#c8d8f1] px-3 py-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#102b68]">
                      DP (%)
                    </label>
                    <select
                      value={kprDpPercent}
                      onChange={(e) => setKprDpPercent(Number(e.target.value))}
                      className="w-full rounded-lg border border-[#c8d8f1] bg-white px-3 py-2.5 text-sm"
                    >
                      {[10, 20, 30, 40, 50].map((v) => (
                        <option key={v} value={v}>
                          {v}%
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#102b68]">
                      Tenor (Tahun)
                    </label>
                    <select
                      value={kprTenor}
                      onChange={(e) => setKprTenor(Number(e.target.value))}
                      className="w-full rounded-lg border border-[#c8d8f1] bg-white px-3 py-2.5 text-sm"
                    >
                      {[5, 8, 10, 12, 15, 20, 25, 30].map((t) => (
                        <option key={t} value={t}>
                          {t} Tahun
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={handleCalculateKpr}
                    className="cursor-pointer rounded-xl bg-gradient-to-r from-[#0647d9] to-[#087edb] px-5 py-2.5 text-sm font-extrabold text-white shadow"
                  >
                    Hitung Simulasi KPR
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowLeadModal(true)}
                    className="cursor-pointer rounded-xl bg-[#e4f2ff] px-5 py-2.5 text-sm font-bold text-[#10449a]"
                  >
                    Minta Detail & Konsultasi via WhatsApp
                  </button>
                </div>

                {kprCalculated && (
                  <div className="mt-4 rounded-xl border border-[#cce5ff] bg-[#edf7ff] p-4 text-sm text-[#102b68]">
                    <p>
                      Plafon Pinjaman:{" "}
                      <strong>{formatRupiah(kprCalculated.principal)}</strong>{" "}
                      (DP: {formatRupiah(kprCalculated.dpAmount)})
                    </p>
                    <p className="mt-1 text-lg">
                      Estimasi Cicilan Bulanan (Anuitas{" "}
                      {kprCalculated.program.fixedRatePercent}%):{" "}
                      <strong className="text-[#0647d9]">
                        {formatRupiah(kprCalculated.monthly)} / bulan
                      </strong>
                    </p>
                    <p className="mt-2 text-xs text-[#526b8e]">
                      * Disclaimer: Hasil perhitungan di atas bersifat estimasi
                      menggunakan metode anuitas, bukan persetujuan resmi bank.
                      Ketentuan akhir mengikuti analisis pihak bank.
                    </p>
                  </div>
                )}

                {showLeadModal && (
                  <div className="animate-modal-fade fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
                    <div className="animate-modal-scale w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                      <div className="mb-3 flex items-center justify-between">
                        <h3 className="text-lg font-extrabold text-[#0b2058]">
                          Konsultasi KPR Lanjut
                        </h3>
                        <button
                          type="button"
                          onClick={() => setShowLeadModal(false)}
                          className="cursor-pointer text-lg font-bold text-[#687b99]"
                        >
                          ✕
                        </button>
                      </div>
                      <form onSubmit={handleSubmitLead} className="space-y-3">
                        <input
                          type="text"
                          required
                          value={leadName}
                          onChange={(e) => setLeadName(e.target.value)}
                          placeholder="Nama lengkap *"
                          className="w-full rounded-lg border border-[#c8d8f1] px-3 py-2 text-sm"
                        />
                        <input
                          type="tel"
                          required
                          value={leadPhone}
                          onChange={(e) => setLeadPhone(e.target.value)}
                          placeholder="Nomor HP / WhatsApp *"
                          className="w-full rounded-lg border border-[#c8d8f1] px-3 py-2 text-sm"
                        />
                        <label className="flex items-start gap-2 text-xs text-[#526b8e]">
                          <input
                            type="checkbox"
                            required
                            checked={leadConsent}
                            onChange={(e) => setLeadConsent(e.target.checked)}
                            className="mt-0.5"
                          />
                          <span>
                            Saya setuju nama dan nomor HP digunakan Times
                            Property untuk menindaklanjuti permintaan konsultasi
                            KPR ini.
                          </span>
                        </label>
                        <button
                          type="submit"
                          className="w-full cursor-pointer rounded-xl bg-[#0647d9] py-2.5 text-sm font-bold text-white"
                        >
                          Lanjut ke WhatsApp
                        </button>
                        {leadStatus && (
                          <p className="text-xs text-[#0875ed]">{leadStatus}</p>
                        )}
                      </form>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Panel Kalkulator DP */}
        {activeTab === "dp" && (
          <div>
            <h2 className="text-2xl font-extrabold text-[#0b2058]">
              Kalkulator DP
            </h2>
            <p className="mt-1 mb-5 text-sm text-[#526b8e]">
              Hitung nominal uang muka dan sisa plafon secara real-time.
            </p>
            <div className="grid max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#102b68]">
                  Harga Properti (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  value={dpCalcPrice}
                  onChange={(e) => setDpCalcPrice(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#c8d8f1] px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#102b68]">
                  Persentase DP (%)
                </label>
                <select
                  value={dpCalcPercent}
                  onChange={(e) => setDpCalcPercent(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#c8d8f1] bg-white px-3 py-2.5 text-sm"
                >
                  {[10, 15, 20, 25, 30, 40, 50].map((v) => (
                    <option key={v} value={v}>
                      {v}%
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-4 rounded-xl border border-[#cce5ff] bg-[#edf7ff] p-4 text-sm text-[#102b68]">
              <p>
                Uang Muka ({dpCalcPercent}%):{" "}
                <strong className="text-[#0647d9]">
                  {formatRupiah(dpNominal)}
                </strong>
              </p>
              <p className="mt-1">
                Sisa Plafon KPR:{" "}
                <strong>{formatRupiah(dpPlafon)}</strong>
              </p>
            </div>
          </div>
        )}

        {/* Panel Hubungi Marketing */}
        {activeTab === "marketing" && (
          <div>
            <h2 className="text-2xl font-extrabold text-[#0b2058]">
              Hubungi Marketing Times Property
            </h2>
            <p className="mt-1 mb-5 text-sm text-[#526b8e]">
              Pilih agen marketing yang ingin dihubungi melalui WhatsApp.
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {agents.map((ag) => (
                <article
                  key={ag.id}
                  className="flex items-center gap-3.5 rounded-xl border border-[#dce9fa] bg-gradient-to-br from-white to-[#f4f9ff] p-4"
                >
                  {ag.photoUrl ? (
                    <img
                      src={ag.photoUrl}
                      alt={ag.fullName}
                      className="h-12 w-12 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0a52d7] to-[#16c8ec] text-base font-extrabold text-white">
                      {ag.fullName.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-extrabold text-[#102b68]">
                      {ag.fullName}
                    </h3>
                    <p className="text-xs text-[#687b99]">
                      {ag.teamName} • {ag.agentCode}
                    </p>
                    <a
                      href={buildWhatsappUrl(
                        ag.whatsappNumber,
                        `Halo ${ag.fullName}, saya ingin konsultasi properti di HomeQ.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-block text-xs font-bold text-[#0869d9] hover:underline"
                    >
                      Hubungi via WhatsApp →
                    </a>
                  </div>
                </article>
              ))}
              {agents.length === 0 && (
                <p className="text-sm text-[#687b99]">
                  Daftar agen marketing akan tampil setelah ditambahkan oleh
                  Admin.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

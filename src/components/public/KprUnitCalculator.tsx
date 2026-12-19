"use client";

import { useEffect, useMemo, useState } from "react";
import {
  buildWhatsappUrl,
  calculateAnnuityMonthlyInstallment,
  formatRupiah,
} from "@/lib/format";

interface BankProgram {
  id: number;
  bankName: string;
  programName: string;
  projectScope: string;
  fixedRatePercent: number;
  fixedYears: number;
  floatingRatePercent: number;
  minTenorYears: number;
  maxTenorYears: number;
}

interface KprUnitCalculatorProps {
  projectName: string;
  listingId: number;
  listingCode: string;
  titleType: string;
  basePrice: number;
  minDp: number | null;
  agentName: string;
  agentWhatsapp: string;
  onWhatsappClick?: () => void;
}

export function KprUnitCalculator({
  projectName,
  listingId,
  listingCode,
  titleType,
  basePrice,
  minDp,
  agentName,
  agentWhatsapp,
  onWhatsappClick,
}: KprUnitCalculatorProps) {
  const defaultMinDp = useMemo(
    () => (minDp !== null && minDp > 0 ? minDp : Math.round(basePrice * 0.1)),
    [basePrice, minDp]
  );

  const [programs, setPrograms] = useState<BankProgram[]>([]);
  const [loadingPrograms, setLoadingPrograms] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedProgramId, setSelectedProgramId] = useState<number | "">("");
  const [dpAmount, setDpAmount] = useState<number>(defaultMinDp);
  const [tenorYears, setTenorYears] = useState<number>(15);

  const [leadName, setLeadName] = useState("");
  const [leadPhone, setLeadPhone] = useState("");
  const [leadConsent, setLeadConsent] = useState(false);
  const [savingSimulation, setSavingSimulation] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    setDpAmount(defaultMinDp);
    setSaveMessage(null);
    setSaveError(null);
  }, [listingId, defaultMinDp]);

  useEffect(() => {
    let active = true;
    setLoadingPrograms(true);
    setLoadError(null);

    fetch("/api/public/banks")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Gagal memuat program KPR bank.");
        }
        return data.programs as BankProgram[];
      })
      .then((list) => {
        if (!active) return;
        setPrograms(list || []);
        if (list && list.length > 0) {
          setSelectedProgramId(list[0].id);
          setTenorYears(
            Math.min(Math.max(15, list[0].minTenorYears), list[0].maxTenorYears)
          );
        }
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(
          err instanceof Error ? err.message : "Gagal memuat program KPR bank."
        );
      })
      .finally(() => {
        if (active) setLoadingPrograms(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const selectedProgram = useMemo(
    () => programs.find((p) => p.id === selectedProgramId) || null,
    [programs, selectedProgramId]
  );

  const clampedTenor = useMemo(() => {
    if (!selectedProgram) return tenorYears;
    return Math.min(
      Math.max(tenorYears, selectedProgram.minTenorYears),
      selectedProgram.maxTenorYears
    );
  }, [selectedProgram, tenorYears]);

  const effectiveMinDp = minDp !== null && minDp > 0 ? minDp : 0;
  const isDpValid = dpAmount >= effectiveMinDp && dpAmount < basePrice;
  const loanPrincipal = Math.max(0, basePrice - dpAmount);

  const fixedMonthly = useMemo(() => {
    if (!selectedProgram || !isDpValid) return 0;
    return calculateAnnuityMonthlyInstallment(
      loanPrincipal,
      selectedProgram.fixedRatePercent,
      clampedTenor
    );
  }, [selectedProgram, isDpValid, loanPrincipal, clampedTenor]);

  const floatingMonthly = useMemo(() => {
    if (!selectedProgram || !isDpValid) return 0;
    return calculateAnnuityMonthlyInstallment(
      loanPrincipal,
      selectedProgram.floatingRatePercent,
      clampedTenor
    );
  }, [selectedProgram, isDpValid, loanPrincipal, clampedTenor]);

  async function handleSaveSimulation(event: React.FormEvent) {
    event.preventDefault();
    if (!selectedProgram || !isDpValid) return;

    setSavingSimulation(true);
    setSaveMessage(null);
    setSaveError(null);

    try {
      const response = await fetch("/api/public/kpr-simulations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bankProgramId: selectedProgram.id,
          propertyPrice: basePrice,
          dpAmount,
          tenorYears: clampedTenor,
          listingId,
          leadName: leadName.trim() || undefined,
          leadPhone: leadPhone.trim() || undefined,
          leadConsent,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Gagal menyimpan simulasi KPR.");
      }
      setSaveMessage(
        "Simulasi KPR berhasil disimpan. Agen kami siap membantu proses pengajuan."
      );
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Gagal menyimpan simulasi KPR."
      );
    } finally {
      setSavingSimulation(false);
    }
  }

  const whatsappText = selectedProgram
    ? `Halo ${agentName}, saya ingin konsultasi KPR untuk ${projectName} - ${titleType} (${listingCode}).\nHarga: ${formatRupiah(basePrice)}\nDP: ${formatRupiah(dpAmount)}\nTenor: ${clampedTenor} tahun\nProgram: ${selectedProgram.bankName} - ${selectedProgram.programName}\nEstimasi cicilan: ${formatRupiah(fixedMonthly)}/bln`
    : `Halo ${agentName}, saya ingin konsultasi KPR untuk ${projectName} - ${titleType} (${listingCode}) dengan harga ${formatRupiah(basePrice)}.`;

  return (
    <div className="mt-6 rounded-2xl border border-[#d6e4fa] bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="text-[11px] font-bold tracking-wide text-[#0875ed] uppercase">
            Simulasi Kredit
          </span>
          <h3 className="text-lg font-extrabold text-[#0b2058]">
            Kalkulator KPR Unit Ini
          </h3>
        </div>
        <span className="text-xs font-semibold text-[#526b8e]">
          Harga Unit: <strong className="text-[#0b2058]">{formatRupiah(basePrice)}</strong>
        </span>
      </div>

      {loadingPrograms ? (
        <p className="mt-4 text-sm text-[#687b99]">
          Memuat program suku bunga bank...
        </p>
      ) : loadError ? (
        <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
          {loadError}
        </p>
      ) : programs.length === 0 ? (
        <p className="mt-4 text-sm text-[#687b99]">
          Belum ada program suku bunga bank aktif saat ini.
        </p>
      ) : (
        <div className="mt-4 grid gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#334e7b]">
                Program Bank
              </label>
              <select
                value={selectedProgramId}
                onChange={(e) => {
                  const id = Number(e.target.value);
                  setSelectedProgramId(id);
                  const found = programs.find((p) => p.id === id);
                  if (found) {
                    setTenorYears((prev) =>
                      Math.min(
                        Math.max(prev, found.minTenorYears),
                        found.maxTenorYears
                      )
                    );
                  }
                }}
                className="w-full rounded-xl border border-[#c7daf5] bg-white px-3 py-2 text-sm text-[#0b2058]"
              >
                {programs.map((program) => (
                  <option key={program.id} value={program.id}>
                    {program.bankName} — {program.programName} (Fixed{" "}
                    {program.fixedRatePercent}% / {program.fixedYears} thn)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 flex items-center justify-between text-xs font-bold text-[#334e7b]">
                <span>Uang Muka (DP)</span>
                <span className="font-semibold text-[#687b99]">
                  {basePrice > 0
                    ? `${Math.round((dpAmount / basePrice) * 100)}%`
                    : "0%"}
                </span>
              </label>
              <input
                type="number"
                min={effectiveMinDp}
                max={basePrice - 1}
                step={1000000}
                value={dpAmount}
                onChange={(e) => setDpAmount(Number(e.target.value) || 0)}
                className="w-full rounded-xl border border-[#c7daf5] px-3 py-2 text-sm text-[#0b2058]"
              />
              {effectiveMinDp > 0 && (
                <p className="mt-1 text-[11px] text-[#687b99]">
                  DP minimal unit ini: {formatRupiah(effectiveMinDp)}
                </p>
              )}
              {!isDpValid && (
                <p className="mt-1 text-[11px] font-semibold text-red-600">
                  DP harus antara {formatRupiah(effectiveMinDp)} dan kurang dari{" "}
                  {formatRupiah(basePrice)}.
                </p>
              )}
            </div>

            {selectedProgram && (
              <div>
                <label className="mb-1 flex items-center justify-between text-xs font-bold text-[#334e7b]">
                  <span>Tenor Pinjaman</span>
                  <span className="text-[#0875ed]">{clampedTenor} tahun</span>
                </label>
                <input
                  type="range"
                  min={selectedProgram.minTenorYears}
                  max={selectedProgram.maxTenorYears}
                  value={clampedTenor}
                  onChange={(e) => setTenorYears(Number(e.target.value))}
                  className="w-full accent-[#0647d9]"
                />
                <div className="flex justify-between text-[11px] text-[#687b99]">
                  <span>{selectedProgram.minTenorYears} thn</span>
                  <span>{selectedProgram.maxTenorYears} thn</span>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#e1eafa] bg-[#f7faff] p-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-[#526b8e]">
                <span>Pokok Pinjaman</span>
                <span className="font-bold text-[#0b2058]">
                  {formatRupiah(loanPrincipal)}
                </span>
              </div>
              <div className="rounded-xl bg-white p-3.5 shadow-sm">
                <p className="text-[11px] font-bold text-[#526b8e] uppercase">
                  Estimasi Cicilan Fixed ({selectedProgram?.fixedRatePercent}%)
                </p>
                <p className="mt-1 text-2xl font-extrabold text-[#0647d9]">
                  {isDpValid ? formatRupiah(fixedMonthly) : "—"}
                  <span className="ml-1 text-xs font-semibold text-[#687b99]">
                    / bulan
                  </span>
                </p>
              </div>
              <div className="flex items-center justify-between text-xs text-[#526b8e]">
                <span>
                  Estimasi Floating ({selectedProgram?.floatingRatePercent}%)
                </span>
                <span className="font-bold text-[#0b2058]">
                  {isDpValid ? `${formatRupiah(floatingMonthly)}/bln` : "—"}
                </span>
              </div>
            </div>

            <form
              onSubmit={(e) => void handleSaveSimulation(e)}
              className="space-y-2.5 border-t border-[#d9e7fc] pt-3"
            >
              <p className="text-xs font-bold text-[#334e7b]">
                Simpan simulasi (opsional)
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  placeholder="Nama lengkap"
                  value={leadName}
                  onChange={(e) => setLeadName(e.target.value)}
                  className="rounded-lg border border-[#c7daf5] bg-white px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="No. WhatsApp"
                  value={leadPhone}
                  onChange={(e) => setLeadPhone(e.target.value)}
                  className="rounded-lg border border-[#c7daf5] bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <label className="flex items-start gap-2 text-[11px] text-[#526b8e]">
                <input
                  type="checkbox"
                  checked={leadConsent}
                  onChange={(e) => setLeadConsent(e.target.checked)}
                  className="mt-0.5 accent-[#0647d9]"
                />
                <span>
                  Saya bersedia dihubungi agen untuk informasi simulasi KPR ini.
                </span>
              </label>

              {saveError && (
                <p className="text-[11px] font-semibold text-red-600">
                  {saveError}
                </p>
              )}
              {saveMessage && (
                <p className="text-[11px] font-semibold text-emerald-700">
                  {saveMessage}
                </p>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="submit"
                  disabled={!isDpValid || !selectedProgram || savingSimulation}
                  className="rounded-xl border border-[#0647d9] bg-white px-4 py-2 text-xs font-extrabold text-[#0647d9] transition hover:bg-[#e8f1ff] disabled:opacity-50"
                >
                  {savingSimulation ? "Menyimpan..." : "Simpan Simulasi"}
                </button>
                <a
                  href={buildWhatsappUrl(agentWhatsapp, whatsappText)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={onWhatsappClick}
                  className="rounded-xl bg-[#0647d9] px-4 py-2 text-xs font-extrabold text-white no-underline transition hover:brightness-105"
                >
                  Tanya KPR via WhatsApp →
                </a>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

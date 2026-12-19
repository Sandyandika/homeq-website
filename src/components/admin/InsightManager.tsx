'use client';

import { useCallback, useEffect, useState } from 'react';
import { BarChart3, Download, Eye, MessageCircle, Calculator, Users } from 'lucide-react';
import { formatRupiah } from '@/lib/format';
import { exportWebsiteInsightPpt } from '@/lib/pptExport';

interface InsightData {
  days: number;
  summary: {
    pageViews: number;
    listingViews: number;
    whatsappClicks: number;
    searchFilters: number;
    kprSimulations: number;
    leadsWithConsent: number;
    publishedListingsCount: number;
  };
  topProperties: {
    listingId: number;
    name: string;
    projectName: string;
    views: number;
    waClicks: number;
  }[];
  topBanks: { bankName: string; programName: string; simulations: number }[];
  dailyTrend: { date: string; views: number; waClicks: number; kpr: number }[];
  recentLeads: {
    id: number;
    leadName: string | null;
    leadPhone: string | null;
    propertyPrice: number;
    estimatedMonthlyInstallment: number;
    bankName: string;
    programName: string;
    createdAt: string;
  }[];
}

export default function InsightManager() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<InsightData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadInsight = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/insights?days=${days}`);
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    loadInsight();
  }, [loadInsight]);

  const handleExportPpt = async () => {
    if (!data) return;
    await exportWebsiteInsightPpt({
      periodLabel: `${days} Hari Terakhir`,
      kpis: [
        { label: 'Total Page View', value: String(data.summary.pageViews) },
        { label: 'Listing Dilihat', value: String(data.summary.listingViews) },
        { label: 'Klik WhatsApp Agen', value: String(data.summary.whatsappClicks) },
        { label: 'Simulasi KPR', value: String(data.summary.kprSimulations) },
        { label: 'Lead KPR (Consent)', value: String(data.summary.leadsWithConsent) },
        { label: 'Listing Published Aktif', value: String(data.summary.publishedListingsCount) },
      ],
      dailyTrend: data.dailyTrend,
      topProperties: data.topProperties,
      topBanks: data.topBanks,
    });
  };

  const maxTrend = Math.max(
    1,
    ...(data?.dailyTrend || []).map((d) => d.views + d.waClicks + d.kpr),
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <h2 className="text-lg font-extrabold text-[#082c78]">
            Insight Traffic Website & Simulasi KPR
          </h2>
          <p className="text-xs text-slate-500">
            Data analitik real-time dari aktivitas pengunjung dan kalkulator KPR.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[7, 30, 90, 365].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                days === d
                  ? 'bg-[#126bff] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {d} Hari
            </button>
          ))}
          <button
            type="button"
            disabled={!data}
            onClick={handleExportPpt}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" /> Export PPT (.pptx)
          </button>
        </div>
      </div>

      {loading || !data ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Memuat analitik website & KPR...
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-[#2563eb]">
                  <Eye className="h-4 w-4" aria-hidden="true" />
                </span>
                Views (Page + Unit)
              </div>
              <div className="mt-3 text-3xl font-extrabold tracking-tight text-[#0f172a]">
                {(data.summary.pageViews + data.summary.listingViews).toLocaleString('id-ID')}
              </div>
              <div className="mt-2 text-[11px] text-slate-500">
                {data.summary.pageViews.toLocaleString('id-ID')} page · {data.summary.listingViews.toLocaleString('id-ID')} unit
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                </span>
                Klik WhatsApp
              </div>
              <div className="mt-3 text-3xl font-extrabold tracking-tight text-emerald-700">
                {data.summary.whatsappClicks.toLocaleString('id-ID')}
              </div>
              <div className="mt-2 text-[11px] text-slate-500">Interaksi dengan agen</div>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                  <Calculator className="h-4 w-4" aria-hidden="true" />
                </span>
                Simulasi KPR
              </div>
              <div className="mt-3 text-3xl font-extrabold tracking-tight text-[#0f172a]">
                {data.summary.kprSimulations.toLocaleString('id-ID')}
              </div>
              <div className="mt-2 text-[11px] text-slate-500">{data.summary.searchFilters.toLocaleString('id-ID')} pencarian difilter</div>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-50 text-cyan-600">
                  <Users className="h-4 w-4" aria-hidden="true" />
                </span>
                Lead KPR (Consent)
              </div>
              <div className="mt-3 text-3xl font-extrabold tracking-tight text-[#0f172a]">
                {data.summary.leadsWithConsent.toLocaleString('id-ID')}
              </div>
              <div className="mt-2 text-[11px] text-slate-500">
                {data.summary.publishedListingsCount.toLocaleString('id-ID')} listing tayang
              </div>
            </div>
          </div>

          {/* Daily Trend Chart */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#082c78]">
              <BarChart3 className="h-4 w-4" /> Aktivitas Harian (14 Hari Aktif Terakhir)
            </h3>
            {data.dailyTrend.length === 0 ? (
              <p className="mt-4 text-xs text-slate-400">Belum ada event tercatat pada periode ini.</p>
            ) : (
              <div className="mt-4 flex h-40 items-end gap-2 overflow-x-auto pb-1">
                {data.dailyTrend.map((d) => {
                  const total = d.views + d.waClicks + d.kpr;
                  const pct = Math.round((total / maxTrend) * 100);
                  return (
                    <div key={d.date} className="flex min-w-[48px] flex-1 flex-col items-center gap-1">
                      <span className="text-[10px] font-bold text-slate-600">{total}</span>
                      <div className="flex h-28 w-full items-end rounded-lg bg-slate-50 p-1">
                        <div
                          style={{ height: `${Math.max(6, pct)}%` }}
                          className="w-full rounded-md bg-[#126bff]"
                          title={`${d.date}: Views ${d.views}, WA ${d.waClicks}, KPR ${d.kpr}`}
                        />
                      </div>
                      <span className="text-[10px] text-slate-500">{d.date.slice(5)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <h3 className="mb-3 text-sm font-extrabold text-[#082c78]">Properti Paling Banyak Dilihat</h3>
              {data.topProperties.length === 0 ? (
                <p className="text-xs text-slate-400">Belum ada interaksi properti.</p>
              ) : (
                <div className="space-y-2 text-xs">
                  {data.topProperties.map((p) => (
                    <div
                      key={p.listingId}
                      className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2"
                    >
                      <span>
                        <strong className="block text-slate-800">{p.name}</strong>
                        <span className="text-slate-500">{p.projectName}</span>
                      </span>
                      <span className="text-slate-600">
                        {p.views} views &bull; <strong className="text-emerald-700">{p.waClicks} WA</strong>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <h3 className="mb-3 text-sm font-extrabold text-[#082c78]">
                Program Bank KPR Terpopuler
              </h3>
              {data.topBanks.length === 0 ? (
                <p className="text-xs text-slate-400">Belum ada simulasi KPR.</p>
              ) : (
                <div className="space-y-2 text-xs">
                  {data.topBanks.map((b, idx) => (
                    <div
                      key={`${b.bankName}-${idx}`}
                      className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2"
                    >
                      <div>
                        <span className="font-bold text-[#082c78]">{b.bankName}</span>{' '}
                        <span className="text-slate-500">- {b.programName}</span>
                      </div>
                      <span className="font-bold text-[#126bff]">{b.simulations}x</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Lead KPR */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)] sm:p-5">
            <div className="mb-3 text-sm font-extrabold text-[#082c78]">
              Daftar Lead KPR Terbaru (Dengan Persetujuan)
            </div>
            {data.recentLeads.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center text-xs text-slate-400">
                Belum ada lead KPR dengan persetujuan.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
                {data.recentLeads.map((l) => (
                  <article key={l.id} className="rounded-xl border border-slate-200/80 bg-white p-3.5 transition hover:border-blue-200">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-[#0f172a]">{l.leadName || 'Nama tidak tersedia'}</div>
                        <div className="text-xs text-slate-500">{l.leadPhone || 'Nomor tidak tersedia'}</div>
                      </div>
                      <span className="rounded-full bg-cyan-50 px-2.5 py-1 text-[10px] font-bold text-cyan-700">
                        {new Date(l.createdAt).toLocaleDateString('id-ID')}
                      </span>
                    </div>
                    <div className="mt-3 flex flex-wrap items-end justify-between gap-3 border-t border-slate-100 pt-3 text-xs">
                      <div>
                        <div className="font-semibold text-[#082c78]">{l.bankName}</div>
                        <div className="text-slate-500">{l.programName}</div>
                        <div className="mt-1 text-slate-500">Harga {formatRupiah(l.propertyPrice)}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Estimasi cicilan/bln</div>
                        <div className="mt-1 font-extrabold text-[#126bff]">{formatRupiah(l.estimatedMonthlyInstallment)}</div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

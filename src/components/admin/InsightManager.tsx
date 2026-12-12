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
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                <Eye className="h-4 w-4 text-[#126bff]" /> Views (Page + Unit)
              </div>
              <div className="mt-2 text-2xl font-black text-[#082c78]">
                {(data.summary.pageViews + data.summary.listingViews).toLocaleString('id-ID')}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                <MessageCircle className="h-4 w-4 text-emerald-600" /> Klik WhatsApp
              </div>
              <div className="mt-2 text-2xl font-black text-emerald-700">
                {data.summary.whatsappClicks.toLocaleString('id-ID')}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                <Calculator className="h-4 w-4 text-amber-600" /> Simulasi KPR
              </div>
              <div className="mt-2 text-2xl font-black text-[#082c78]">
                {data.summary.kprSimulations.toLocaleString('id-ID')}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                <Users className="h-4 w-4 text-cyan-600" /> Lead KPR (Consent)
              </div>
              <div className="mt-2 text-2xl font-black text-[#082c78]">
                {data.summary.leadsWithConsent.toLocaleString('id-ID')}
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
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-4 py-3 text-sm font-extrabold text-[#082c78]">
              Daftar Lead KPR Terbaru (Dengan Persetujuan)
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Nama</th>
                  <th className="px-4 py-2.5">No. HP / WA</th>
                  <th className="px-4 py-2.5">Bank</th>
                  <th className="px-4 py-2.5">Harga Properti</th>
                  <th className="px-4 py-2.5">Est. Cicilan/bln</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recentLeads.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-5 text-center text-slate-400">
                      Belum ada lead KPR dengan persetujuan.
                    </td>
                  </tr>
                ) : (
                  data.recentLeads.map((l) => (
                    <tr key={l.id}>
                      <td className="px-4 py-2.5 font-bold text-slate-800">{l.leadName || '-'}</td>
                      <td className="px-4 py-2.5 font-mono">{l.leadPhone || '-'}</td>
                      <td className="px-4 py-2.5">
                        {l.bankName} ({l.programName})
                      </td>
                      <td className="px-4 py-2.5">{formatRupiah(l.propertyPrice)}</td>
                      <td className="px-4 py-2.5 font-bold text-[#126bff]">
                        {formatRupiah(l.estimatedMonthlyInstallment)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

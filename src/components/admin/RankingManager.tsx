'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  Building2,
  CheckCircle2,
  Download,
  Edit3,
  Plus,
  Trash2,
  TrendingUp,
  Upload,
  Users,
} from 'lucide-react';
import { exportAgentRankingPpt } from '@/lib/pptExport';
import { getRankingCategorySeries } from '@/lib/rankings';

type RankingCategory =
  | 'BEST_LISTING'
  | 'BEST_UNIT'
  | 'BEST_ACHIEVEMENT'
  | 'BEST_SELLING';

function formatRankingMetric(category: RankingCategory, value: number): string {
  const formatted = value.toLocaleString('id-ID');
  if (category === 'BEST_ACHIEVEMENT' || category === 'BEST_SELLING') {
    return `Rp ${formatted}`;
  }
  return `${formatted} ${category === 'BEST_LISTING' ? 'listing' : 'unit'}`;
}

interface AgentProfileItem {
  id: number;
  agentCode: string;
  fullName: string;
  teamName: string;
  whatsappNumber: string;
  photoUrl: string | null;
  user: { id: number; email: string; isActive: boolean } | null;
  _count: { listings: number; rankings: number };
}

interface LeaderboardEntry {
  agentId: number;
  agentCode: string;
  fullName: string;
  teamName: string;
  photoUrl: string | null;
  totalValue: number;
  entriesCount: number;
}

interface ChartBucket {
  key: string;
  label: string;
  BEST_LISTING: number;
  BEST_UNIT: number;
  BEST_ACHIEVEMENT: number;
  BEST_SELLING: number;
}

interface ComparisonItem {
  category: RankingCategory;
  current: number;
  previous: number;
  deltaPercent: number;
}

interface RankingRecordItem {
  id: number;
  agentId: number;
  category: RankingCategory;
  metricValue: number;
  periodLabel: string;
  recordedDate: string;
  agent: {
    id: number;
    agentCode: string;
    fullName: string;
    teamName: string;
  };
}

const CATEGORY_META: Record<
  RankingCategory,
  { title: string; badge: string; barColor: string }
> = {
  BEST_LISTING: {
    title: 'Best Listing',
    badge: 'bg-blue-50 text-blue-700 border-blue-200',
    barColor: 'bg-[#126bff]',
  },
  BEST_UNIT: {
    title: 'Best Unit',
    badge: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    barColor: 'bg-[#28d8f4]',
  },
  BEST_ACHIEVEMENT: {
    title: 'Best Achievement',
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
    barColor: 'bg-amber-500',
  },
  BEST_SELLING: {
    title: 'Best Selling',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    barColor: 'bg-emerald-500',
  },
};

export default function RankingManager() {
  const [subTab, setSubTab] = useState<'ranking' | 'agents'>('ranking');
  const [period, setPeriod] = useState<'day' | 'month' | 'year'>('month');
  const [agents, setAgents] = useState<AgentProfileItem[]>([]);
  const [records, setRecords] = useState<RankingRecordItem[]>([]);
  const [leaderboards, setLeaderboards] = useState<Record<RankingCategory, LeaderboardEntry[]>>({
    BEST_LISTING: [],
    BEST_UNIT: [],
    BEST_ACHIEVEMENT: [],
    BEST_SELLING: [],
  });
  const [chartSeries, setChartSeries] = useState<ChartBucket[]>([]);
  const [comparison, setComparison] = useState<ComparisonItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Form ranking
  const [rankForm, setRankForm] = useState({
    agentId: '',
    category: 'BEST_LISTING' as RankingCategory,
    metricValue: '10',
    periodLabel: 'Desember 2026',
    recordedDate: new Date().toISOString().slice(0, 10),
  });

  // Form Master Agent
  const [agentForm, setAgentForm] = useState({
    id: undefined as number | undefined,
    agentCode: '',
    fullName: '',
    teamName: 'Times Property',
    whatsappNumber: '',
    photoUrl: '',
    createAccount: false,
    email: '',
    password: '',
  });
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [rankRes, agentRes] = await Promise.all([
        fetch(`/api/admin/rankings?period=${period}`),
        fetch('/api/admin/agents'),
      ]);
      const rankData = await rankRes.json();
      const agentData = await agentRes.json();

      if (rankRes.ok) {
        setRecords(rankData.records || []);
        setLeaderboards(
          rankData.leaderboards || {
            BEST_LISTING: [],
            BEST_UNIT: [],
            BEST_ACHIEVEMENT: [],
            BEST_SELLING: [],
          },
        );
        setChartSeries(rankData.chartSeries || []);
        setComparison(rankData.comparison || []);
      }

      if (agentRes.ok) {
        const list: AgentProfileItem[] = agentData.agents || [];
        setAgents(list);
        if (!rankForm.agentId && list[0]) {
          setRankForm((prev) => ({ ...prev, agentId: String(list[0].id) }));
        }
      }
    } finally {
      setLoading(false);
    }
  }, [period, rankForm.agentId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleAddRanking = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch('/api/admin/rankings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        agentId: Number(rankForm.agentId),
        category: rankForm.category,
        metricValue: Number(rankForm.metricValue),
        periodLabel: rankForm.periodLabel,
        recordedDate: rankForm.recordedDate,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ type: 'err', text: data.error || 'Gagal menyimpan peringkat.' });
      return;
    }
    setFeedback({ type: 'ok', text: 'Nilai peringkat berhasil ditambahkan.' });
    await loadAll();
  };

  const handleDeleteRanking = async (id: number) => {
    const res = await fetch(`/api/admin/rankings/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setFeedback({ type: 'ok', text: 'Catatan peringkat dihapus.' });
      await loadAll();
    }
  };

  const handleSaveAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const url = agentForm.id ? `/api/admin/agents/${agentForm.id}` : '/api/admin/agents';
    const method = agentForm.id ? 'PATCH' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(agentForm),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ type: 'err', text: data.error || 'Gagal menyimpan agen.' });
      return;
    }
    setAgentForm({
      id: undefined,
      agentCode: '',
      fullName: '',
      teamName: 'Times Property',
      whatsappNumber: '',
      photoUrl: '',
      createAccount: false,
      email: '',
      password: '',
    });
    setFeedback({ type: 'ok', text: 'Profil agen berhasil disimpan.' });
    await loadAll();
  };

  const handleUploadAgentPhoto = async (file: File | undefined) => {
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const fd = new FormData();
      fd.append('scope', 'agent');
      fd.append('files', file);
      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (res.ok && data.files?.[0]?.url) {
        setAgentForm((prev) => ({ ...prev, photoUrl: data.files[0].url }));
      }
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleExportPpt = async () => {
    const label =
      period === 'day' ? 'Harian (7 Hari)' : period === 'year' ? 'Tahunan (5 Tahun)' : 'Bulanan (12 Bulan)';
    await exportAgentRankingPpt({
      periodLabel: label,
      leaderboards,
      comparison,
      chartSeries,
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('ranking')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold ${
              subTab === 'ranking'
                ? 'bg-[#082c78] text-white'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            <Award className="h-4 w-4" /> Peringkat 4 Kategori
          </button>
          <button
            type="button"
            onClick={() => setSubTab('agents')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold ${
              subTab === 'agents'
                ? 'bg-[#082c78] text-white'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            <Users className="h-4 w-4" /> Master Agen ({agents.length})
          </button>
        </div>

        {subTab === 'ranking' && (
          <div className="flex flex-wrap items-center gap-2">
            {(['day', 'month', 'year'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                  period === p
                    ? 'bg-[#126bff] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {p === 'day' ? '7 Hari' : p === 'month' ? '12 Bulan' : '5 Tahun'}
              </button>
            ))}
            <button
              type="button"
              onClick={handleExportPpt}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <Download className="h-3.5 w-3.5" /> Export PPT (.pptx)
            </button>
          </div>
        )}
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-2 text-xs font-semibold ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {subTab === 'ranking' ? (
        <>
          {/* Period-over-Period Comparison */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {comparison.map((c) => (
              <div
                key={c.category}
                className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)]"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${CATEGORY_META[c.category].badge}`}
                  >
                    {CATEGORY_META[c.category].title}
                  </span>
                  <span
                    className={`inline-flex items-center gap-0.5 text-xs font-bold ${
                      c.deltaPercent >= 0 ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    <TrendingUp className="h-3.5 w-3.5" />
                    {c.deltaPercent >= 0 ? '+' : ''}
                    {c.deltaPercent}%
                  </span>
                </div>
                <div className="mt-3 text-3xl font-extrabold tracking-tight text-[#0f172a]">
                  {formatRankingMetric(c.category, c.current)}
                </div>
                <div className="text-[11px] text-slate-500">
                  Periode sebelumnya: {formatRankingMetric(c.category, c.previous)}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {(
              ['BEST_LISTING', 'BEST_UNIT', 'BEST_ACHIEVEMENT', 'BEST_SELLING'] as RankingCategory[]
            ).map((category) => {
              const series = getRankingCategorySeries(chartSeries, category);
              const maxValue = Math.max(1, ...series.map((bucket) => bucket.value));
              return (
                <section
                  key={category}
                  aria-label={`Tren historis ${CATEGORY_META[category].title}`}
                  className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)]"
                >
                  <h3 className="text-sm font-extrabold text-[#082c78]">
                    Tren Historis {CATEGORY_META[category].title} ({category === 'BEST_ACHIEVEMENT' || category === 'BEST_SELLING' ? 'Rp' : category === 'BEST_LISTING' ? 'listing' : 'unit'})
                  </h3>
                  <div className="mt-4 flex h-44 items-end gap-2 overflow-x-auto pb-1">
                    {series.map((bucket) => {
                      const heightPct = Math.round((bucket.value / maxValue) * 100);
                      return (
                        <div
                          key={bucket.key}
                          className="flex min-w-[44px] flex-1 flex-col items-center gap-1"
                        >
                          <span className="text-[10px] font-bold text-slate-600">
                            {formatRankingMetric(category, bucket.value)}
                          </span>
                          <div className="flex h-32 w-full items-end justify-center rounded-lg bg-slate-50 p-1">
                            <div
                              style={{ height: `${Math.max(4, heightPct)}%` }}
                              className={`w-full rounded-md ${CATEGORY_META[category].barColor}`}
                              title={`${bucket.label}: ${bucket.value.toLocaleString('id-ID')}`}
                            />
                          </div>
                          <span className="text-[10px] font-semibold text-slate-500">
                            {bucket.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>

          {/* 4 Separate Leaderboards */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {(
              ['BEST_LISTING', 'BEST_UNIT', 'BEST_ACHIEVEMENT', 'BEST_SELLING'] as RankingCategory[]
            ).map((cat) => (
              <div
                key={cat}
                className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)]"
              >
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-[#082c78]">
                    {CATEGORY_META[cat].title}
                  </h3>
                  <span className="text-[11px] font-semibold text-slate-400">
                    Kategori Terpisah
                  </span>
                </div>
                <div className="space-y-2">
                  {leaderboards[cat].length === 0 ? (
                    <div className="text-xs text-slate-400">Belum ada skor pada kategori ini.</div>
                  ) : (
                    leaderboards[cat].slice(0, 5).map((entry, idx) => (
                      <div
                        key={entry.agentId}
                        className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#082c78] font-bold text-white">
                            {idx + 1}
                          </span>
                          <div>
                            <div className="font-bold text-slate-800">{entry.fullName}</div>
                            <div className="text-[11px] text-slate-500">
                              {entry.agentCode} &bull; {entry.teamName}
                            </div>
                          </div>
                        </div>
                        <div className="text-right font-extrabold text-[#126bff]">
                          {formatRankingMetric(cat, entry.totalValue)}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Input Ranking Form */}
          <form
            onSubmit={handleAddRanking}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <h3 className="mb-3 text-sm font-extrabold text-[#082c78]">
              Input Skor Peringkat Agent
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-6 text-xs">
              <select
                required
                value={rankForm.agentId}
                onChange={(e) => setRankForm({ ...rankForm, agentId: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 sm:col-span-2"
              >
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.fullName} ({a.agentCode})
                  </option>
                ))}
              </select>

              <select
                value={rankForm.category}
                onChange={(e) =>
                  setRankForm({ ...rankForm, category: e.target.value as RankingCategory })
                }
                className="rounded-xl border border-slate-200 px-3 py-2"
              >
                <option value="BEST_LISTING">Best Listing</option>
                <option value="BEST_UNIT">Best Unit</option>
                <option value="BEST_ACHIEVEMENT">Best Achievement</option>
                <option value="BEST_SELLING">Best Selling</option>
              </select>

              <input
                type="number"
                step="0.01"
                required
                value={rankForm.metricValue}
                onChange={(e) => setRankForm({ ...rankForm, metricValue: e.target.value })}
                placeholder="Nilai"
                className="rounded-xl border border-slate-200 px-3 py-2"
              />

              <input
                type="date"
                required
                value={rankForm.recordedDate}
                onChange={(e) => setRankForm({ ...rankForm, recordedDate: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2"
              />

              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#126bff] px-4 py-2 font-bold text-white hover:bg-[#082c78]"
              >
                <Plus className="h-4 w-4" /> Simpan
              </button>
            </div>
          </form>

          {/* Recent Ranking Logs */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)] sm:p-5">
            <div className="mb-3 text-sm font-extrabold text-[#082c78]">Catatan Peringkat Terbaru</div>
            {loading ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-10 text-center text-sm text-slate-500">
                Memuat catatan peringkat...
              </div>
            ) : records.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-10 text-center text-sm text-slate-500">
                Belum ada catatan peringkat.
              </div>
            ) : (
              <div className="space-y-2.5">
                {records.slice(0, 20).map((r) => (
                  <article key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 transition hover:border-blue-200">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#0f172a]">{r.agent.fullName}</div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>{r.recordedDate}</span>
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${CATEGORY_META[r.category].badge}`}>
                          {CATEGORY_META[r.category].title}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right text-sm font-extrabold text-[#082c78]">
                        {formatRankingMetric(r.category, r.metricValue)}
                      </div>
                      <button
                        type="button"
                        aria-label={`Hapus catatan peringkat ${r.agent.fullName}`}
                        onClick={() => handleDeleteRanking(r.id)}
                        className="rounded-lg bg-rose-50 p-2 text-rose-600 hover:bg-rose-100"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      ) : (
        /* Master Agen Sub-tab */
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: 'Total Agen', value: agents.length, icon: Users, tone: 'bg-blue-50 text-[#2563eb]' },
              { label: 'Akun Aktif', value: agents.filter((agent) => agent.user?.isActive).length, icon: CheckCircle2, tone: 'bg-emerald-50 text-emerald-600' },
              { label: 'Listing Agen', value: agents.reduce((total, agent) => total + agent._count.listings, 0), icon: Building2, tone: 'bg-cyan-50 text-cyan-700' },
              { label: 'Catatan Peringkat', value: agents.reduce((total, agent) => total + agent._count.rankings, 0), icon: Award, tone: 'bg-amber-50 text-amber-600' },
            ].map(({ label, value, icon: Icon, tone }) => (
              <div key={label} className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                  <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${tone}`}>
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  {label}
                </div>
                <div className="mt-3 text-3xl font-extrabold tracking-tight text-[#0f172a]">
                  {value.toLocaleString('id-ID')}
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSaveAgent}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 text-xs shadow-[0_1px_3px_rgba(15,23,42,0.03)] sm:p-5"
          >
            <h3 className="mb-3 text-sm font-extrabold text-[#082c78]">
              {agentForm.id ? 'Edit Profil Agen' : 'Tambah Master Agen Baru'}
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <input
                required
                disabled={Boolean(agentForm.id)}
                value={agentForm.agentCode}
                onChange={(e) => setAgentForm({ ...agentForm, agentCode: e.target.value })}
                placeholder="Kode Agen (TP-001)"
                className="rounded-xl border border-slate-200 px-3 py-2 disabled:bg-slate-100"
              />
              <input
                required
                value={agentForm.fullName}
                onChange={(e) => setAgentForm({ ...agentForm, fullName: e.target.value })}
                placeholder="Nama Lengkap Agen"
                className="rounded-xl border border-slate-200 px-3 py-2"
              />
              <input
                required
                value={agentForm.teamName}
                onChange={(e) => setAgentForm({ ...agentForm, teamName: e.target.value })}
                placeholder="Nama Tim"
                className="rounded-xl border border-slate-200 px-3 py-2"
              />
              <input
                required
                value={agentForm.whatsappNumber}
                onChange={(e) => setAgentForm({ ...agentForm, whatsappNumber: e.target.value })}
                placeholder="WhatsApp (0812...)"
                className="rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 font-bold text-slate-700 hover:bg-slate-50">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingPhoto ? 'Uploading...' : 'Foto Agen (WebP)'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleUploadAgentPhoto(e.target.files?.[0])}
                    className="hidden"
                  />
                </label>
                {!agentForm.id && (
                  <label className="inline-flex items-center gap-2 font-bold text-slate-700">
                    <input
                      type="checkbox"
                      checked={agentForm.createAccount}
                      onChange={(e) =>
                        setAgentForm({ ...agentForm, createAccount: e.target.checked })
                      }
                    />
                    Buat Akun Login Role AGENT
                  </label>
                )}
              </div>

              <button
                type="submit"
                className="rounded-xl bg-[#126bff] px-4 py-2 font-bold text-white hover:bg-[#082c78]"
              >
                {agentForm.id ? 'Update Agen' : 'Tambah Agen'}
              </button>
            </div>

            {!agentForm.id && agentForm.createAccount && (
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="email"
                  required
                  value={agentForm.email}
                  onChange={(e) => setAgentForm({ ...agentForm, email: e.target.value })}
                  placeholder="Email Login Agen"
                  className="rounded-xl border border-slate-200 px-3 py-2"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={agentForm.password}
                  onChange={(e) => setAgentForm({ ...agentForm, password: e.target.value })}
                  placeholder="Password (min 6 karakter)"
                  className="rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
            )}
          </form>

          <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)] sm:p-5">
            <div className="mb-3 text-sm font-extrabold text-[#082c78]">Daftar Master Agen</div>
            {agents.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-10 text-center text-sm text-slate-500">
                Belum ada master agen.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
                {agents.map((a) => (
                  <article key={a.id} className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 transition hover:border-blue-200 hover:shadow-[0_6px_20px_rgba(15,23,42,0.05)]">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-blue-50 text-sm font-extrabold text-[#2563eb]">
                        {a.photoUrl ? (
                          <img src={a.photoUrl} alt="" className="h-full w-full object-cover" />
                        ) : (
                          a.fullName.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-[#0f172a]">{a.fullName}</div>
                        <div className="truncate text-xs text-slate-500">{a.agentCode} · {a.teamName}</div>
                        <div className="truncate text-[11px] text-slate-500">{a.whatsappNumber}</div>
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${a.user?.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                            {a.user ? (a.user.isActive ? 'Akun Aktif' : 'Akun Nonaktif') : 'Tanpa akun'}
                          </span>
                          {a.user && <span className="truncate text-[10px] text-slate-400">{a.user.email}</span>}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label={`Edit profil ${a.fullName}`}
                      onClick={() => setAgentForm({
                        id: a.id,
                        agentCode: a.agentCode,
                        fullName: a.fullName,
                        teamName: a.teamName,
                        whatsappNumber: a.whatsappNumber,
                        photoUrl: a.photoUrl || '',
                        createAccount: false,
                        email: '',
                        password: '',
                      })}
                      className="shrink-0 rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

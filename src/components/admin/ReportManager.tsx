'use client';

import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Circle, Plus, Trash2 } from 'lucide-react';

interface WorkReportItem {
  id: number;
  reportDate: string;
  taskTitle: string;
  status: string;
  isCompleted: boolean;
  notes: string | null;
  admin: { id: number; name: string; email: string };
}

interface ReportSummary {
  total: number;
  completed: number;
  pending: number;
}

export default function ReportManager() {
  const [reports, setReports] = useState<WorkReportItem[]>([]);
  const [summary, setSummary] = useState<ReportSummary>({ total: 0, completed: 0, pending: 0 });
  const [loading, setLoading] = useState(true);
  const [taskTitle, setTaskTitle] = useState('');
  const [reportDate, setReportDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'OPEN' | 'DONE'>('ALL');
  const [saving, setSaving] = useState(false);

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/reports');
      const data = await res.json();
      if (res.ok) {
        setReports(data.reports || []);
        setSummary(data.summary);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskTitle: taskTitle.trim(),
          reportDate,
          notes: notes.trim() || null,
          status: 'Belum dikerjakan',
          isCompleted: false,
        }),
      });
      if (res.ok) {
        setTaskTitle('');
        setNotes('');
        await loadReports();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (item: WorkReportItem) => {
    const nextDone = !item.isCompleted;
    const res = await fetch('/api/admin/reports', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: item.id,
        isCompleted: nextDone,
        status: nextDone ? 'Selesai' : 'Belum dikerjakan',
      }),
    });
    if (res.ok) await loadReports();
  };

  const handleDelete = async (id: number) => {
    const res = await fetch(`/api/admin/reports?id=${id}`, { method: 'DELETE' });
    if (res.ok) await loadReports();
  };

  const completionRate = summary.total
    ? Math.round((summary.completed / summary.total) * 100)
    : 0;
  const visibleReports = reports.filter((report) => {
    if (filter === 'OPEN') return !report.isCompleted;
    if (filter === 'DONE') return report.isCompleted;
    return true;
  });
  const filterTabs: { key: typeof filter; label: string; count: number }[] = [
    { key: 'ALL', label: 'Semua', count: reports.length },
    { key: 'OPEN', label: 'Belum Selesai', count: reports.filter((report) => !report.isCompleted).length },
    { key: 'DONE', label: 'Selesai', count: reports.filter((report) => report.isCompleted).length },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Total Tugas', value: summary.total, tone: 'bg-blue-50 text-[#2563eb]' },
          { label: 'Selesai', value: summary.completed, tone: 'bg-emerald-50 text-emerald-600' },
          { label: 'Belum Selesai', value: summary.pending, tone: 'bg-amber-50 text-amber-600' },
          { label: 'Progres Selesai', value: `${completionRate}%`, tone: 'bg-cyan-50 text-cyan-700' },
        ].map(({ label, value, tone }) => (
          <div key={label} className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
              <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${tone}`}>
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              </span>
              {label}
            </div>
            <div className="mt-3 text-3xl font-extrabold tracking-tight text-[#0f172a]">
              {typeof value === 'number' ? value.toLocaleString('id-ID') : value}
            </div>
            {label === 'Progres Selesai' && (
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${completionRate}%` }} />
              </div>
            )}
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)] sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-[#082c78]">Report Kerja Harian Admin</h2>
            <p className="text-xs text-slate-500">
              Checklist progres tugas operasional harian tim admin HomeQ.
            </p>
          </div>
        </div>

        <form onSubmit={handleAdd} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-6 text-xs">
          <input
            required
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            placeholder="Judul tugas (contoh: Verifikasi harga cluster baru)"
            className="rounded-xl border border-slate-200 px-3 py-2 sm:col-span-3"
          />
          <input
            type="date"
            required
            value={reportDate}
            onChange={(e) => setReportDate(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2"
          />
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Catatan (opsional)"
            className="rounded-xl border border-slate-200 px-3 py-2"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#126bff] px-4 py-2 font-bold text-white hover:bg-[#082c78]"
          >
            <Plus className="h-4 w-4" /> Tambah Tugas
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)] sm:p-5">
        <div className="mb-4 flex flex-wrap items-center gap-2 border-b border-slate-100 pb-3.5">
          {filterTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                filter === tab.key ? 'bg-[#eff6ff] text-[#2563eb] ring-1 ring-blue-100' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${filter === tab.key ? 'bg-[#2563eb] text-white' : 'bg-slate-100 text-slate-500'}`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {loading ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-10 text-center text-sm text-slate-500">
            Memuat daftar tugas...
          </div>
        ) : visibleReports.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-10 text-center text-sm text-slate-500">
            Belum ada tugas untuk filter ini.
          </div>
        ) : (
          <div className="space-y-2.5">
          {visibleReports.map((r) => (
            <div
              key={r.id}
              className="flex items-start justify-between gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 transition hover:border-blue-200 hover:shadow-[0_6px_20px_rgba(15,23,42,0.05)]"
            >
              <button
                type="button"
                onClick={() => handleToggle(r)}
                aria-label={`${r.isCompleted ? 'Tandai belum selesai' : 'Tandai selesai'}: ${r.taskTitle}`}
                className="flex min-w-0 flex-1 items-start gap-3 text-left"
              >
                {r.isCompleted ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                ) : (
                  <Circle className="mt-0.5 h-5 w-5 shrink-0 text-slate-300" />
                )}
                <div className="min-w-0">
                  <div
                    className={`text-sm font-bold ${
                      r.isCompleted ? 'text-slate-400 line-through' : 'text-[#082c78]'
                    }`}
                  >
                    <span className="break-words">{r.taskTitle}</span>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500">
                    {r.reportDate} &bull; PIC: {r.admin.name}
                    {r.notes ? ` • ${r.notes}` : ''}
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    r.isCompleted
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {r.status}
                </span>
                <button
                  type="button"
                  aria-label={`Hapus tugas ${r.taskTitle}`}
                  onClick={() => handleDelete(r.id)}
                  className="rounded-lg bg-rose-50 p-2 text-rose-600 hover:bg-rose-100"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
          </div>
        )}
      </section>
    </div>
  );
}

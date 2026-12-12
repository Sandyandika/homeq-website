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

export default function ReportManager() {
  const [reports, setReports] = useState<WorkReportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [taskTitle, setTaskTitle] = useState('');
  const [reportDate, setReportDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/reports');
      const data = await res.json();
      if (res.ok) setReports(data.reports || []);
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

  const completedCount = reports.filter((r) => r.isCompleted).length;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-[#082c78]">Report Kerja Harian Admin</h2>
            <p className="text-xs text-slate-500">
              Checklist progres tugas operasional harian tim admin HomeQ.
            </p>
          </div>
          <div className="rounded-xl bg-blue-50 px-3 py-1.5 text-xs font-bold text-[#082c78]">
            Selesai: {completedCount}/{reports.length}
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
      </div>

      <div className="space-y-2">
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
            Memuat daftar tugas...
          </div>
        ) : reports.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
            Belum ada tugas report kerja.
          </div>
        ) : (
          reports.map((r) => (
            <div
              key={r.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm"
            >
              <button
                type="button"
                onClick={() => handleToggle(r)}
                className="flex flex-1 items-start gap-3 text-left"
              >
                {r.isCompleted ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                ) : (
                  <Circle className="mt-0.5 h-5 w-5 shrink-0 text-slate-300" />
                )}
                <div>
                  <div
                    className={`text-sm font-bold ${
                      r.isCompleted ? 'text-slate-400 line-through' : 'text-[#082c78]'
                    }`}
                  >
                    {r.taskTitle}
                  </div>
                  <div className="text-[11px] text-slate-500">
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
                  onClick={() => handleDelete(r.id)}
                  className="rounded-lg bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

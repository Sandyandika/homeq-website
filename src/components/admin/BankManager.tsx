'use client';

import { useCallback, useEffect, useState } from 'react';
import { Building2, CheckCircle2, Edit3, Layers3, Plus, Trash2 } from 'lucide-react';

interface BankProgram {
  id: number;
  bankName: string;
  programName: string;
  projectScope: 'GENERAL' | 'SPECIAL';
  fixedRatePercent: number;
  fixedYears: number;
  floatingRatePercent: number;
  minTenorYears: number;
  maxTenorYears: number;
  isActive: boolean;
}

const EMPTY_FORM = {
  id: undefined as number | undefined,
  bankName: '',
  programName: '',
  projectScope: 'GENERAL' as 'GENERAL' | 'SPECIAL',
  fixedRatePercent: '4.5',
  fixedYears: '3',
  floatingRatePercent: '9.5',
  minTenorYears: '5',
  maxTenorYears: '25',
  isActive: true,
};

export default function BankManager() {
  const [banks, setBanks] = useState<BankProgram[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);
  const [filter, setFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE' | 'SPECIAL'>('ALL');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const activeCount = banks.filter((bank) => bank.isActive).length;
  const specialCount = banks.filter((bank) => bank.projectScope === 'SPECIAL').length;
  const visibleBanks = banks.filter((bank) => {
    if (filter === 'ACTIVE') return bank.isActive;
    if (filter === 'INACTIVE') return !bank.isActive;
    if (filter === 'SPECIAL') return bank.projectScope === 'SPECIAL';
    return true;
  });
  const filterTabs: { key: typeof filter; label: string; count: number }[] = [
    { key: 'ALL', label: 'Semua', count: banks.length },
    { key: 'ACTIVE', label: 'Aktif', count: activeCount },
    { key: 'INACTIVE', label: 'Nonaktif', count: banks.length - activeCount },
    { key: 'SPECIAL', label: 'Proyek Khusus', count: specialCount },
  ];

  const loadBanks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/banks');
      const data = await res.json();
      if (res.ok) setBanks(data.banks || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBanks();
  }, [loadBanks]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const url = form.id ? `/api/admin/banks/${form.id}` : '/api/admin/banks';
      const method = form.id ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bankName: form.bankName,
          programName: form.programName,
          projectScope: form.projectScope,
          fixedRatePercent: Number(form.fixedRatePercent),
          fixedYears: Number(form.fixedYears),
          floatingRatePercent: Number(form.floatingRatePercent),
          minTenorYears: Number(form.minTenorYears),
          maxTenorYears: Number(form.maxTenorYears),
          isActive: form.isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error || 'Gagal menyimpan program KPR.' });
        return;
      }
      setForm(EMPTY_FORM);
      setFeedback({ type: 'ok', text: 'Program KPR bank berhasil disimpan.' });
      await loadBanks();
    } catch {
      setFeedback({ type: 'err', text: 'Gagal menghubungi server.' });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (bank: BankProgram) => {
    const res = await fetch(`/api/admin/banks/${bank.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !bank.isActive }),
    });
    if (res.ok) await loadBanks();
  };

  const handleDelete = async (bank: BankProgram) => {
    const res = await fetch(`/api/admin/banks/${bank.id}`, { method: 'DELETE' });
    const data = await res.json();
    if (res.ok) {
      setFeedback({
        type: 'ok',
        text: data.message || `Program ${bank.programName} dihapus.`,
      });
      await loadBanks();
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Total Program', value: banks.length, icon: Building2, tone: 'bg-blue-50 text-[#2563eb]' },
          { label: 'Program Aktif', value: activeCount, icon: CheckCircle2, tone: 'bg-emerald-50 text-emerald-600' },
          { label: 'Cakupan Umum', value: banks.length - specialCount, icon: Layers3, tone: 'bg-cyan-50 text-cyan-700' },
          { label: 'Proyek Khusus', value: specialCount, icon: Layers3, tone: 'bg-amber-50 text-amber-600' },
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

      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)] sm:p-5">
        <div>
          <h2 className="text-lg font-extrabold text-[#082c78]">Manajemen Suku Bunga Bank KPR</h2>
          <p className="text-xs text-slate-500">
            Program aktif di sini langsung dipakai oleh Kalkulator KPR di halaman publik.
          </p>
        </div>

        {feedback && (
          <div
            className={`mt-3 rounded-xl border px-4 py-2 text-xs font-semibold ${
              feedback.type === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-rose-200 bg-rose-50 text-rose-800'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-4">
          <input
            required
            value={form.bankName}
            onChange={(e) => setForm({ ...form, bankName: e.target.value })}
            placeholder="Nama Bank (BCA, Mandiri...)"
            className="rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#126bff]"
          />
          <input
            required
            value={form.programName}
            onChange={(e) => setForm({ ...form, programName: e.target.value })}
            placeholder="Nama Program (KPR Fix 3 Thn)"
            className="rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#126bff] sm:col-span-2"
          />
          <select
            value={form.projectScope}
            onChange={(e) =>
              setForm({ ...form, projectScope: e.target.value as 'GENERAL' | 'SPECIAL' })
            }
            className="rounded-xl border border-slate-200 px-3 py-2"
          >
            <option value="GENERAL">Umum (GENERAL)</option>
            <option value="SPECIAL">Proyek Khusus (SPECIAL)</option>
          </select>

          <div>
            <label className="mb-1 block font-bold text-slate-600">Fixed Rate (%)</label>
            <input
              type="number"
              step="0.01"
              required
              value={form.fixedRatePercent}
              onChange={(e) => setForm({ ...form, fixedRatePercent: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            />
          </div>
          <div>
            <label className="mb-1 block font-bold text-slate-600">Masa Fixed (Thn)</label>
            <input
              type="number"
              required
              value={form.fixedYears}
              onChange={(e) => setForm({ ...form, fixedYears: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            />
          </div>
          <div>
            <label className="mb-1 block font-bold text-slate-600">Floating Rate (%)</label>
            <input
              type="number"
              step="0.01"
              required
              value={form.floatingRatePercent}
              onChange={(e) => setForm({ ...form, floatingRatePercent: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            />
          </div>
          <div className="flex items-end gap-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#126bff] px-4 py-2 font-bold text-white hover:bg-[#082c78]"
            >
              <Plus className="h-4 w-4" />
              {form.id ? 'Update Program' : 'Tambah Program'}
            </button>
            {form.id && (
              <button
                type="button"
                onClick={() => setForm(EMPTY_FORM)}
                className="rounded-xl border border-slate-200 px-3 py-2 font-bold text-slate-600"
              >
                Batal
              </button>
            )}
          </div>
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
            Memuat data bank...
          </div>
        ) : visibleBanks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-10 text-center text-sm text-slate-500">
            Tidak ada program untuk filter ini.
          </div>
        ) : (
          <div className="space-y-2.5">
            {visibleBanks.map((b) => (
              <article key={b.id} className="grid grid-cols-1 items-center gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 transition hover:border-blue-200 hover:shadow-[0_6px_20px_rgba(15,23,42,0.05)] sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1.2fr)_auto]">
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-[#0f172a]">{b.bankName}</div>
                  <div className="truncate text-xs text-slate-500">{b.programName}</div>
                  <span className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${b.projectScope === 'SPECIAL' ? 'bg-violet-50 text-violet-700' : 'bg-slate-100 text-slate-600'}`}>
                    {b.projectScope === 'SPECIAL' ? 'Proyek Khusus' : 'Umum'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Fixed / Floating</div>
                    <div className="mt-1 font-semibold text-slate-700">
                      <span className="text-emerald-700">{b.fixedRatePercent}%</span> ({b.fixedYears} thn) · {b.floatingRatePercent}%
                    </div>
                    <div className="mt-1 text-slate-500">Tenor {b.minTenorYears}–{b.maxTenorYears} thn</div>
                  </div>
                  <div className="flex items-center sm:justify-center">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(b)}
                      className={`rounded-full px-3 py-1 text-xs font-bold ${b.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}
                    >
                      {b.isActive ? 'Aktif' : 'Nonaktif'}
                    </button>
                  </div>
                </div>
                <div className="flex justify-end gap-1.5">
                  <button
                    type="button"
                    aria-label={`Edit program ${b.programName}`}
                    onClick={() => setForm({
                      id: b.id,
                      bankName: b.bankName,
                      programName: b.programName,
                      projectScope: b.projectScope,
                      fixedRatePercent: String(b.fixedRatePercent),
                      fixedYears: String(b.fixedYears),
                      floatingRatePercent: String(b.floatingRatePercent),
                      minTenorYears: String(b.minTenorYears),
                      maxTenorYears: String(b.maxTenorYears),
                      isActive: b.isActive,
                    })}
                    className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Hapus program ${b.programName}`}
                    onClick={() => handleDelete(b)}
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
    </div>
  );
}

'use client';

import { useCallback, useEffect, useState } from 'react';
import { Edit3, Plus, Trash2 } from 'lucide-react';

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
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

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
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-lg font-extrabold text-[#082c78]">Manajemen Suku Bunga Bank KPR</h2>
        <p className="text-xs text-slate-500">
          Program aktif di sini langsung dipakai oleh Kalkulator KPR di halaman publik.
        </p>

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

        <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4 text-xs">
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
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Bank & Program</th>
              <th className="px-4 py-3">Scope</th>
              <th className="px-4 py-3">Bunga Fixed / Floating</th>
              <th className="px-4 py-3">Tenor</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                  Memuat data bank...
                </td>
              </tr>
            ) : (
              banks.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="font-bold text-[#082c78]">{b.bankName}</div>
                    <div className="text-xs text-slate-600">{b.programName}</div>
                  </td>
                  <td className="px-4 py-3 text-xs font-bold text-slate-600">{b.projectScope}</td>
                  <td className="px-4 py-3 text-xs">
                    <span className="font-bold text-emerald-700">{b.fixedRatePercent}%</span> (
                    {b.fixedYears} thn) &bull; Floating {b.floatingRatePercent}%
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {b.minTenorYears}–{b.maxTenorYears} thn
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(b)}
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        b.isActive
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {b.isActive ? 'Aktif' : 'Nonaktif'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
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
                          })
                        }
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(b)}
                        className="rounded-lg bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

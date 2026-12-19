'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Check, CircleDollarSign, X } from 'lucide-react';
import { formatRupiah } from '@/lib/format';

interface MemberOption {
  id: number;
  user: { name: string; email: string };
}

interface RewardTransaction {
  id: number;
  amount: number | string;
  description: string | null;
  status: 'PENDING' | 'VALID' | 'REJECTED';
  createdAt: string;
  validatedAt: string | null;
  member: { user: { name: string; email: string } };
}

interface RewardSummary {
  PENDING: number;
  VALID: number;
  REJECTED: number;
  validAmount: number;
}

export default function RewardTransactionManager() {
  const [members, setMembers] = useState<MemberOption[]>([]);
  const [transactions, setTransactions] = useState<RewardTransaction[]>([]);
  const [summary, setSummary] = useState<RewardSummary>({
    PENDING: 0,
    VALID: 0,
    REJECTED: 0,
    validAmount: 0,
  });
  const [memberProfileId, setMemberProfileId] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/admin/reward-transactions');
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gagal memuat transaksi.');
      setMembers(data.members || []);
      setTransactions(data.transactions || []);
      setSummary(data.summary);
      if (data.members?.[0]) {
        setMemberProfileId((current) => current || String(data.members[0].id));
      }
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Gagal memuat transaksi.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setWorking(true);
    setFeedback(null);
    try {
      const response = await fetch('/api/admin/reward-transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberProfileId: Number(memberProfileId), amount, description }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gagal mencatat transaksi.');
      setAmount('');
      setDescription('');
      setFeedback({ type: 'ok', text: 'Transaksi tercatat dan menunggu validasi.' });
      await loadData();
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Gagal mencatat transaksi.',
      });
    } finally {
      setWorking(false);
    }
  }

  async function handleReview(id: number, status: 'VALID' | 'REJECTED') {
    setWorking(true);
    setFeedback(null);
    try {
      const response = await fetch(`/api/admin/reward-transactions/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gagal meninjau transaksi.');
      setFeedback({
        type: 'ok',
        text: status === 'VALID'
          ? 'Transaksi valid; statistik member dan tiket undian diperbarui.'
          : 'Transaksi ditolak.',
      });
      await loadData();
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Gagal meninjau transaksi.',
      });
    } finally {
      setWorking(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Menunggu Validasi', value: summary.PENDING.toLocaleString('id-ID'), icon: CircleDollarSign, tone: 'bg-amber-50 text-amber-600' },
          { label: 'Transaksi Valid', value: summary.VALID.toLocaleString('id-ID'), icon: Check, tone: 'bg-emerald-50 text-emerald-600' },
          { label: 'Transaksi Ditolak', value: summary.REJECTED.toLocaleString('id-ID'), icon: X, tone: 'bg-rose-50 text-rose-600' },
          { label: 'Nilai Tervalidasi', value: formatRupiah(summary.validAmount), icon: CircleDollarSign, tone: 'bg-blue-50 text-[#2563eb]' },
        ].map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
              <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${tone}`}>
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              {label}
            </div>
            <div className="mt-3 truncate text-3xl font-extrabold tracking-tight text-[#0f172a]">
              {value}
            </div>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)] sm:p-5">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#082c78]">
          <CircleDollarSign className="h-5 w-5" /> HOMEQ REWARDS: Transaksi Member
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Catat transaksi member, lalu validasi transaksi selesai/paid. Satu tiket diberikan per transaksi valid.
        </p>
        <form onSubmit={handleCreate} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
          <select
            required
            value={memberProfileId}
            onChange={(event) => setMemberProfileId(event.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm sm:col-span-2"
            disabled={members.length === 0}
          >
            {members.length === 0 ? <option value="">Belum ada member aktif</option> : null}
            {members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.user.name} ({member.user.email})
              </option>
            ))}
          </select>
          <input
            type="number"
            min="0.01"
            step="0.01"
            required
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder="Nilai transaksi (Rp)"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            maxLength={500}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Keterangan / referensi"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={working || members.length === 0}
            className="rounded-xl bg-[#126bff] px-4 py-2 text-sm font-bold text-white disabled:opacity-50 sm:col-span-4 sm:justify-self-end"
          >
            Catat Transaksi
          </button>
        </form>
      </section>

      {feedback && (
        <p
          role="status"
          className={`rounded-xl border px-4 py-2 text-sm ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {feedback.text}
        </p>
      )}

      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)] sm:p-5">
        <div className="mb-3 text-sm font-extrabold text-[#082c78]">
          Transaksi Terbaru
        </div>
        {loading ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-10 text-center text-sm text-slate-500">
            Memuat transaksi...
          </div>
        ) : transactions.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-10 text-center text-sm text-slate-500">
            Belum ada transaksi.
          </div>
        ) : (
          <div className="space-y-2.5">
            {transactions.map((transaction) => (
              <article key={transaction.id} className="grid grid-cols-1 items-center gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 transition hover:border-blue-200 hover:shadow-[0_6px_20px_rgba(15,23,42,0.05)] sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto]">
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-[#0f172a]">{transaction.member.user.name}</div>
                  <div className="truncate text-xs text-slate-500">{transaction.member.user.email}</div>
                  {transaction.description ? (
                    <div className="mt-1 truncate text-xs text-slate-500">{transaction.description}</div>
                  ) : null}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 sm:block">
                  <div className="text-sm font-extrabold text-[#082c78]">
                    {formatRupiah(Number(transaction.amount))}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500">
                    {new Date(transaction.createdAt).toLocaleDateString('id-ID')}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                    transaction.status === 'VALID' ? 'bg-emerald-50 text-emerald-700' :
                    transaction.status === 'REJECTED' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'
                  }`}>
                    {transaction.status === 'PENDING' ? 'Menunggu' : transaction.status === 'VALID' ? 'Valid' : 'Ditolak'}
                  </span>
                  {transaction.status === 'PENDING' ? (
                    <div className="inline-flex gap-2">
                      <button
                        type="button"
                        disabled={working}
                        onClick={() => handleReview(transaction.id, 'VALID')}
                        aria-label={`Validasi transaksi ${transaction.id}`}
                        className="rounded-lg bg-emerald-50 p-2 text-emerald-700 disabled:opacity-50"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={working}
                        onClick={() => handleReview(transaction.id, 'REJECTED')}
                        aria-label={`Tolak transaksi ${transaction.id}`}
                        className="rounded-lg bg-rose-50 p-2 text-rose-700 disabled:opacity-50"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400">Selesai</span>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

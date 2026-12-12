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

export default function RewardTransactionManager() {
  const [members, setMembers] = useState<MemberOption[]>([]);
  const [transactions, setTransactions] = useState<RewardTransaction[]>([]);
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
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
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

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-4 py-3 text-sm font-extrabold text-[#082c78]">
          Transaksi Terbaru
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-xs">
            <thead className="bg-slate-50 font-bold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Nilai</th>
                <th className="px-4 py-3">Dibuat</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-400">Memuat...</td></tr>
              ) : transactions.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-400">Belum ada transaksi.</td></tr>
              ) : transactions.map((transaction) => (
                <tr key={transaction.id}>
                  <td className="px-4 py-3">
                    <strong className="block text-slate-800">{transaction.member.user.name}</strong>
                    <span className="text-slate-500">{transaction.member.user.email}</span>
                  </td>
                  <td className="px-4 py-3 font-semibold">{formatRupiah(Number(transaction.amount))}</td>
                  <td className="px-4 py-3">
                    <span>{new Date(transaction.createdAt).toLocaleDateString('id-ID')}</span>
                    {transaction.description ? <span className="block text-slate-500">{transaction.description}</span> : null}
                  </td>
                  <td className="px-4 py-3 font-bold">
                    {transaction.status === 'PENDING' ? 'Menunggu' : transaction.status === 'VALID' ? 'Valid' : 'Ditolak'}
                  </td>
                  <td className="px-4 py-3 text-right">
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
                      <span className="text-slate-400">Selesai</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

'use client';

import { useCallback, useEffect, useState } from 'react';
import { Search, ShieldAlert } from 'lucide-react';

interface AuditLogItem {
  id: number;
  action: string;
  entityType: string;
  entityId: string;
  oldValues: Record<string, unknown> | null;
  newValues: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: string;
  actor: { id: number; name: string; email: string; role: string };
}

export default function AuditLogViewer() {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [entityType, setEntityType] = useState('ALL');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (entityType !== 'ALL') params.set('entityType', entityType);
      if (q.trim()) params.set('q', q.trim());
      const res = await fetch(`/api/admin/audit-logs?${params.toString()}`);
      const data = await res.json();
      if (res.ok) setLogs(data.logs || []);
    } finally {
      setLoading(false);
    }
  }, [entityType, q]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#082c78]">
            <ShieldAlert className="h-5 w-5 text-[#126bff]" /> Audit Log Sistem (Append-Only)
          </h2>
          <p className="text-xs text-slate-500">
            Catatan riwayat perubahan harga, status listing, WA agen, peringkat, dan hapus permanen.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={entityType}
            onChange={(e) => setEntityType(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 font-bold text-slate-700"
          >
            <option value="ALL">Semua Entitas</option>
            <option value="Listing">Listing</option>
            <option value="AgentProfile">AgentProfile</option>
            <option value="AgentRanking">AgentRanking</option>
            <option value="BankKprProgram">BankKprProgram</option>
            <option value="ListingHighlight">ListingHighlight</option>
            <option value="AdminWorkReport">AdminWorkReport</option>
          </select>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari aksi / aktor..."
              className="rounded-xl border border-slate-200 py-2 pl-8 pr-3 outline-none focus:border-[#126bff]"
            />
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 font-bold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Waktu</th>
                <th className="px-4 py-3">Aktor</th>
                <th className="px-4 py-3">Aksi & Entitas</th>
                <th className="px-4 py-3">Perubahan (Old &rarr; New)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-slate-400">
                    Memuat audit log...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-slate-400">
                    Belum ada catatan audit log.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="align-top hover:bg-slate-50/70">
                    <td className="px-4 py-3 whitespace-nowrap text-slate-500">
                      {new Date(log.createdAt).toLocaleString('id-ID')}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-800">{log.actor.name}</div>
                      <div className="text-[11px] text-slate-400">{log.actor.role}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-block rounded bg-blue-50 px-2 py-0.5 font-bold text-[#126bff]">
                        {log.action}
                      </span>
                      <div className="mt-1 text-[11px] text-slate-500">
                        {log.entityType} #{log.entityId}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-600">
                      {log.oldValues && (
                        <div className="text-rose-700">
                          OLD: {JSON.stringify(log.oldValues)}
                        </div>
                      )}
                      {log.newValues && (
                        <div className="text-emerald-700">
                          NEW: {JSON.stringify(log.newValues)}
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

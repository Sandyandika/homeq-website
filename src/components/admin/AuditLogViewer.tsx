'use client';

import { useCallback, useEffect, useState } from 'react';
import { Activity, Search, ShieldAlert, Users } from 'lucide-react';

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

interface AuditSummary {
  total: number;
  actionTypes: number;
  entityTypes: number;
  actors: number;
}

export default function AuditLogViewer() {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [summary, setSummary] = useState<AuditSummary>({
    total: 0,
    actionTypes: 0,
    entityTypes: 0,
    actors: 0,
  });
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
      if (res.ok) {
        setLogs(data.logs || []);
        setSummary(data.summary);
      }
    } finally {
      setLoading(false);
    }
  }, [entityType, q]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)] sm:p-5">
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Total Hasil Filter', value: summary.total, icon: ShieldAlert, tone: 'bg-blue-50 text-[#2563eb]' },
          { label: 'Jenis Aksi', value: summary.actionTypes, icon: Activity, tone: 'bg-cyan-50 text-cyan-700' },
          { label: 'Jenis Entitas', value: summary.entityTypes, icon: ShieldAlert, tone: 'bg-amber-50 text-amber-600' },
          { label: 'Aktor Terlibat', value: summary.actors, icon: Users, tone: 'bg-emerald-50 text-emerald-600' },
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
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-[#082c78]">Riwayat Perubahan</h3>
          <span className="text-[11px] font-semibold text-slate-400">
            Menampilkan {logs.length.toLocaleString('id-ID')} dari {summary.total.toLocaleString('id-ID')} hasil
          </span>
        </div>
        {loading ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-10 text-center text-sm text-slate-500">
            Memuat audit log...
          </div>
        ) : logs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-10 text-center text-sm text-slate-500">
            Belum ada catatan audit log.
          </div>
        ) : (
          <div className="space-y-2.5">
            {logs.map((log) => (
              <article key={log.id} className="rounded-xl border border-slate-200/80 bg-white p-3.5 transition hover:border-blue-200">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#2563eb]">
                      <Activity className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-[#126bff]">
                          {log.action}
                        </span>
                        <span className="text-xs font-semibold text-slate-700">
                          {log.entityType} #{log.entityId}
                        </span>
                      </div>
                      <div className="mt-1 text-xs font-bold text-[#0f172a]">{log.actor.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {log.actor.role}
                      </div>
                    </div>
                  </div>
                  <time className="shrink-0 text-[11px] text-slate-500">
                    {new Date(log.createdAt).toLocaleString('id-ID')}
                  </time>
                </div>
                {(log.oldValues || log.newValues) && (
                  <div className="mt-3 grid grid-cols-1 gap-2 border-t border-slate-100 pt-3 sm:grid-cols-2">
                    {log.oldValues && (
                      <div className="min-w-0 rounded-lg bg-rose-50/70 p-2.5">
                        <div className="mb-1 text-[10px] font-extrabold uppercase tracking-wide text-rose-700">Sebelum</div>
                        <pre className="overflow-x-auto whitespace-pre-wrap break-all font-mono text-[10px] text-rose-800">
                          {JSON.stringify(log.oldValues, null, 2)}
                        </pre>
                      </div>
                    )}
                    {log.newValues && (
                      <div className="min-w-0 rounded-lg bg-emerald-50/70 p-2.5">
                        <div className="mb-1 text-[10px] font-extrabold uppercase tracking-wide text-emerald-700">Sesudah</div>
                        <pre className="overflow-x-auto whitespace-pre-wrap break-all font-mono text-[10px] text-emerald-800">
                          {JSON.stringify(log.newValues, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

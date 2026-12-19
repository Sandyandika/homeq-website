'use client';

import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Clock3, Plus, Star, Trash2 } from 'lucide-react';
import { formatRupiah } from '@/lib/format';

interface HighlightItem {
  id: number;
  listingId: number;
  startDate: string;
  endDate: string;
  sortOrder: number;
  isActive: boolean;
  listing: {
    id: number;
    listingCode: string;
    titleType: string;
    basePrice: number;
    project: { name: string };
    cluster: { name: string } | null;
    photos: { photoUrl: string }[];
  };
}

interface PublishedListingOption {
  id: number;
  listingCode: string;
  titleType: string;
  basePrice: number;
  project: { name: string };
  cluster: { name: string } | null;
}

type HighlightStatus = 'ACTIVE' | 'UPCOMING' | 'EXPIRED' | 'INACTIVE';

function getHighlightStatus(item: HighlightItem, today: string): HighlightStatus {
  if (!item.isActive) return 'INACTIVE';
  if (item.startDate > today) return 'UPCOMING';
  if (item.endDate < today) return 'EXPIRED';
  return 'ACTIVE';
}

export default function HighlightManager() {
  const [highlights, setHighlights] = useState<HighlightItem[]>([]);
  const [publishedListings, setPublishedListings] = useState<PublishedListingOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [listingId, setListingId] = useState('');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().slice(0, 10);
  });
  const [sortOrder, setSortOrder] = useState('1');
  const [filter, setFilter] = useState<'ALL' | HighlightStatus>('ALL');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const today = new Date().toISOString().slice(0, 10);
  const counts = {
    all: highlights.length,
    active: highlights.filter((item) => getHighlightStatus(item, today) === 'ACTIVE').length,
    upcoming: highlights.filter((item) => getHighlightStatus(item, today) === 'UPCOMING').length,
    inactive: highlights.filter((item) => getHighlightStatus(item, today) === 'INACTIVE').length,
    expired: highlights.filter((item) => getHighlightStatus(item, today) === 'EXPIRED').length,
  };
  const visibleHighlights = highlights.filter(
    (item) => filter === 'ALL' || getHighlightStatus(item, today) === filter,
  );
  const filterTabs: { key: typeof filter; label: string; count: number }[] = [
    { key: 'ALL', label: 'Semua', count: counts.all },
    { key: 'ACTIVE', label: 'Tayang', count: counts.active },
    { key: 'UPCOMING', label: 'Terjadwal', count: counts.upcoming },
    { key: 'EXPIRED', label: 'Berakhir', count: counts.expired },
    { key: 'INACTIVE', label: 'Nonaktif', count: counts.inactive },
  ];

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/highlights');
      const data = await res.json();
      if (res.ok) {
        setHighlights(data.highlights || []);
        const opts: PublishedListingOption[] = data.publishedListings || [];
        setPublishedListings(opts);
        if (!listingId && opts[0]) setListingId(String(opts[0].id));
      }
    } finally {
      setLoading(false);
    }
  }, [listingId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!listingId) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/highlights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          listingId: Number(listingId),
          startDate,
          endDate,
          sortOrder: Number(sortOrder),
          isActive: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error || 'Gagal menambah highlight.' });
        return;
      }
      setFeedback({ type: 'ok', text: 'Highlight berhasil ditambahkan ke carousel Hot Deals.' });
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (item: HighlightItem) => {
    const res = await fetch(`/api/admin/highlights/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !item.isActive }),
    });
    if (res.ok) await loadData();
  };

  const handleDelete = async (item: HighlightItem) => {
    const res = await fetch(`/api/admin/highlights/${item.id}`, { method: 'DELETE' });
    if (res.ok) {
      setFeedback({ type: 'ok', text: 'Highlight dihapus.' });
      await loadData();
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Total Highlight', value: counts.all, icon: Star, tone: 'bg-blue-50 text-[#2563eb]' },
          { label: 'Sedang Tayang', value: counts.active, icon: CalendarDays, tone: 'bg-emerald-50 text-emerald-600' },
          { label: 'Terjadwal', value: counts.upcoming, icon: Clock3, tone: 'bg-amber-50 text-amber-600' },
          { label: 'Nonaktif / Berakhir', value: counts.inactive + counts.expired, icon: Clock3, tone: 'bg-slate-100 text-slate-500' },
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
          <h2 className="text-lg font-extrabold text-[#082c78]">Manajemen Highlight / Hot Deals</h2>
          <p className="text-xs text-slate-500">
            Listing berstatus PUBLISHED yang dipilih di sini akan tampil di Carousel Hot Deals publik.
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

        <form onSubmit={handleAdd} className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-5">
          <div className="sm:col-span-2">
            <label className="mb-1 block font-bold text-slate-600">Pilih Listing Published</label>
            <select
              required
              value={listingId}
              onChange={(e) => setListingId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            >
              {publishedListings.length === 0 && <option value="">Tidak ada listing PUBLISHED</option>}
              {publishedListings.map((l) => (
                <option key={l.id} value={l.id}>
                  [{l.listingCode}] {l.project.name} - {l.titleType}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block font-bold text-slate-600">Mulai</label>
            <input
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            />
          </div>

          <div>
            <label className="mb-1 block font-bold text-slate-600">Selesai</label>
            <input
              type="date"
              required
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            />
          </div>

          <div className="flex items-end gap-2">
            <div className="w-20">
              <label className="mb-1 block font-bold text-slate-600">Urutan</label>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-2 py-2"
              />
            </div>
            <button
              type="submit"
              disabled={saving || publishedListings.length === 0}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#126bff] px-3 py-2 font-bold text-white hover:bg-[#082c78] disabled:opacity-50"
            >
              <Plus className="h-4 w-4" /> Tambah
            </button>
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
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
            Memuat highlight...
          </div>
        ) : visibleHighlights.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
            Belum ada highlight untuk filter ini.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {visibleHighlights.map((h) => {
            const status = getHighlightStatus(h, today);
            return (
            <div
              key={h.id}
              className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 transition hover:border-blue-200 hover:shadow-[0_6px_20px_rgba(15,23,42,0.05)]"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl border border-slate-200/80 bg-slate-100">
                  {h.listing.photos[0] ? (
                    <img
                      src={h.listing.photos[0].photoUrl}
                      alt={h.listing.titleType}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-amber-500">
                      <Star className="h-5 w-5" />
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#126bff]">
                    #{h.sortOrder} &bull; {h.listing.project.name}
                  </div>
                  <div className="truncate font-bold text-[#082c78]">{h.listing.titleType}</div>
                  <div className="text-xs font-semibold text-slate-600">
                    {formatRupiah(h.listing.basePrice)}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {h.startDate} s/d {h.endDate}
                  </div>
                  <span className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700' :
                    status === 'UPCOMING' ? 'bg-amber-50 text-amber-700' :
                    status === 'EXPIRED' ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-500'
                  }`}>
                    {status === 'ACTIVE' ? 'Sedang Tayang' : status === 'UPCOMING' ? 'Terjadwal' : status === 'EXPIRED' ? 'Berakhir' : 'Nonaktif'}
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 flex-col items-end gap-2">
                <button
                  type="button"
                  onClick={() => handleToggle(h)}
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                  h.isActive
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                {h.isActive ? 'Aktif' : 'Nonaktif'}
                </button>
                <button
                  type="button"
                aria-label={`Hapus highlight ${h.listing.titleType}`}
                  onClick={() => handleDelete(h)}
                  className="rounded-lg bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
            );
          })}
          </div>
        )}
      </section>
    </div>
  );
}

'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Eye,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
  Archive,
  RotateCcw,
} from 'lucide-react';
import { formatRupiah } from '@/lib/format';

type AdminStatus = 'DRAFT' | 'APPROVED' | 'PUBLISHED' | 'ARCHIVED';
type AvailStatus = 'AVAILABLE' | 'SOLD' | 'RENTED';

interface ProjectOption {
  id: number;
  name: string;
  location: string;
  developerName: string | null;
  clusters: { id: number; name: string }[];
}

interface AgentOption {
  id: number;
  agentCode: string;
  fullName: string;
  teamName: string;
  whatsappNumber: string;
}

interface ListingItem {
  id: number;
  listingCode: string;
  projectId: number;
  clusterId: number | null;
  agentId: number;
  titleType: string;
  typeCode: string | null;
  propertyCategory: string;
  transactionType: 'SALE' | 'RENT';
  rentPeriod: 'MONTHLY' | 'YEARLY' | null;
  landDimension: string | null;
  landArea: number | null;
  buildingArea: number | null;
  floors: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  facilities: string[] | null;
  basePrice: number;
  minDp: number | null;
  priceSource: string | null;
  isPriceConfirmed: boolean;
  availabilityStatus: AvailStatus;
  adminStatus: AdminStatus;
  paymentMethods: string[];
  installmentTenor: number | null;
  installmentDp: number | null;
  isPromo: boolean;
  promoDetails: string | null;
  notes: string | null;
  project: { id: number; name: string; location: string; developerName: string | null };
  cluster: { id: number; name: string } | null;
  agent: AgentOption;
  photos: { id: number; photoUrl: string; sortOrder: number }[];
}

interface ListingFormState {
  id?: number;
  listingCode: string;
  projectName: string;
  projectLocation: string;
  developerName: string;
  clusterName: string;
  agentId: string;
  titleType: string;
  typeCode: string;
  propertyCategory: string;
  transactionType: 'SALE' | 'RENT';
  rentPeriod: 'MONTHLY' | 'YEARLY';
  landDimension: string;
  landArea: string;
  buildingArea: string;
  floors: string;
  bedrooms: string;
  bathrooms: string;
  facilitiesText: string;
  basePrice: string;
  minDp: string;
  priceSource: string;
  isPriceConfirmed: boolean;
  availabilityStatus: AvailStatus;
  paymentMethods: string[];
  installmentTenor: string;
  installmentDp: string;
  isPromo: boolean;
  promoDetails: string;
  notes: string;
  photoUrls: string[];
}

const EMPTY_FORM: ListingFormState = {
  listingCode: '',
  projectName: '',
  projectLocation: '',
  developerName: '',
  clusterName: '',
  agentId: '',
  titleType: '',
  typeCode: '',
  propertyCategory: 'Rumah',
  transactionType: 'SALE',
  rentPeriod: 'YEARLY',
  landDimension: '',
  landArea: '',
  buildingArea: '',
  floors: '2',
  bedrooms: '3',
  bathrooms: '2',
  facilitiesText: '',
  basePrice: '',
  minDp: '',
  priceSource: 'Developer Pricelist',
  isPriceConfirmed: false,
  availabilityStatus: 'AVAILABLE',
  paymentMethods: ['KPR'],
  installmentTenor: '',
  installmentDp: '',
  isPromo: false,
  promoDetails: '',
  notes: '',
  photoUrls: [],
};

const STATUS_BADGE: Record<AdminStatus, string> = {
  DRAFT: 'bg-slate-100 text-slate-700 border-slate-200',
  APPROVED: 'bg-amber-50 text-amber-700 border-amber-200',
  PUBLISHED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  ARCHIVED: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function ListingManager() {
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [agents, setAgents] = useState<AgentOption[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ListingFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<ListingItem | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      if (searchQuery.trim()) params.set('q', searchQuery.trim());

      const [listRes, metaRes] = await Promise.all([
        fetch(`/api/admin/listings?${params.toString()}`),
        fetch('/api/admin/projects'),
      ]);

      const listData = await listRes.json();
      const metaData = await metaRes.json();

      if (listRes.ok) setListings(listData.listings || []);
      if (metaRes.ok) {
        setProjects(metaData.projects || []);
        setAgents(metaData.agents || []);
      }
    } catch {
      setFeedback({ type: 'err', text: 'Gagal memuat data listing.' });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchQuery]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setForm({
      ...EMPTY_FORM,
      agentId: agents[0] ? String(agents[0].id) : '',
    });
    setModalOpen(true);
    setFeedback(null);
  };

  const openEditModal = (item: ListingItem) => {
    setForm({
      id: item.id,
      listingCode: item.listingCode,
      projectName: item.project.name,
      projectLocation: item.project.location,
      developerName: item.project.developerName || '',
      clusterName: item.cluster?.name || '',
      agentId: String(item.agentId),
      titleType: item.titleType,
      typeCode: item.typeCode || '',
      propertyCategory: item.propertyCategory,
      transactionType: item.transactionType,
      rentPeriod: item.rentPeriod || 'YEARLY',
      landDimension: item.landDimension || '',
      landArea: item.landArea !== null ? String(item.landArea) : '',
      buildingArea: item.buildingArea !== null ? String(item.buildingArea) : '',
      floors: item.floors !== null ? String(item.floors) : '',
      bedrooms: item.bedrooms !== null ? String(item.bedrooms) : '',
      bathrooms: item.bathrooms !== null ? String(item.bathrooms) : '',
      facilitiesText: Array.isArray(item.facilities) ? item.facilities.join(', ') : '',
      basePrice: String(item.basePrice),
      minDp: item.minDp !== null ? String(item.minDp) : '',
      priceSource: item.priceSource || '',
      isPriceConfirmed: item.isPriceConfirmed,
      availabilityStatus: item.availabilityStatus,
      paymentMethods: Array.isArray(item.paymentMethods) ? item.paymentMethods : ['KPR'],
      installmentTenor: item.installmentTenor !== null ? String(item.installmentTenor) : '',
      installmentDp: item.installmentDp !== null ? String(item.installmentDp) : '',
      isPromo: item.isPromo,
      promoDetails: item.promoDetails || '',
      notes: item.notes || '',
      photoUrls: item.photos.map((p) => p.photoUrl),
    });
    setModalOpen(true);
    setFeedback(null);
  };

  const handleProjectNameChange = (name: string) => {
    const matched = projects.find((p) => p.name.toLowerCase() === name.trim().toLowerCase());
    setForm((prev) => ({
      ...prev,
      projectName: name,
      projectLocation: matched ? matched.location : prev.projectLocation,
      developerName: matched?.developerName || prev.developerName,
    }));
  };

  const togglePaymentMethod = (method: string) => {
    setForm((prev) => {
      const exists = prev.paymentMethods.includes(method);
      const next = exists
        ? prev.paymentMethods.filter((m) => m !== method)
        : [...prev.paymentMethods, method];
      return { ...prev, paymentMethods: next.length > 0 ? next : [method] };
    });
  };

  const handleUploadPhotos = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const remaining = 10 - form.photoUrls.length;
    if (remaining <= 0) {
      setFeedback({ type: 'err', text: 'Maksimal 10 foto per listing.' });
      return;
    }

    setUploadingPhotos(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append('scope', 'listing');
      Array.from(files)
        .slice(0, remaining)
        .forEach((f) => fd.append('files', f));

      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error || 'Upload foto gagal.' });
        return;
      }
      const urls: string[] = (data.files || []).map((f: { url: string }) => f.url);
      setForm((prev) => ({ ...prev, photoUrls: [...prev.photoUrls, ...urls].slice(0, 10) }));
    } catch {
      setFeedback({ type: 'err', text: 'Terjadi kesalahan saat mengupload foto.' });
    } finally {
      setUploadingPhotos(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const payload = {
      listingCode: form.listingCode.trim() || undefined,
      projectName: form.projectName,
      projectLocation: form.projectLocation,
      developerName: form.developerName,
      clusterName: form.clusterName,
      agentId: Number(form.agentId),
      titleType: form.titleType,
      typeCode: form.typeCode,
      propertyCategory: form.propertyCategory,
      transactionType: form.transactionType,
      rentPeriod: form.transactionType === 'RENT' ? form.rentPeriod : null,
      landDimension: form.landDimension,
      landArea: form.landArea,
      buildingArea: form.buildingArea,
      floors: form.floors,
      bedrooms: form.bedrooms,
      bathrooms: form.bathrooms,
      facilities: form.facilitiesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      basePrice: form.basePrice,
      minDp: form.minDp,
      priceSource: form.priceSource,
      isPriceConfirmed: form.isPriceConfirmed,
      availabilityStatus: form.availabilityStatus,
      paymentMethods: form.paymentMethods,
      installmentTenor: form.installmentTenor,
      installmentDp: form.installmentDp,
      isPromo: form.isPromo,
      promoDetails: form.promoDetails,
      notes: form.notes,
      photoUrls: form.photoUrls,
    };

    try {
      const url = form.id ? `/api/admin/listings/${form.id}` : '/api/admin/listings';
      const method = form.id ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error || 'Gagal menyimpan listing.' });
        return;
      }

      setModalOpen(false);
      setFeedback({
        type: 'ok',
        text: form.id ? 'Listing berhasil diperbarui.' : 'Listing baru dibuat (status DRAFT).',
      });
      await loadData();
    } catch {
      setFeedback({ type: 'err', text: 'Gagal menghubungi server.' });
    } finally {
      setSaving(false);
    }
  };

  const handleStatusTransition = async (item: ListingItem, nextStatus: AdminStatus) => {
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/listings/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminStatus: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error || 'Transisi status gagal.' });
        return;
      }
      setFeedback({
        type: 'ok',
        text: `Listing ${item.listingCode} dipindahkan ke ${nextStatus}.`,
      });
      await loadData();
    } catch {
      setFeedback({ type: 'err', text: 'Gagal mengubah status listing.' });
    }
  };

  const handlePermanentDelete = async () => {
    if (!deleteTarget || deleteConfirmText !== deleteTarget.listingCode) return;
    try {
      const res = await fetch(`/api/admin/listings/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error || 'Gagal menghapus listing.' });
      } else {
        setFeedback({
          type: 'ok',
          text: `Listing ${deleteTarget.listingCode} dihapus permanen.`,
        });
        await loadData();
      }
    } catch {
      setFeedback({ type: 'err', text: 'Gagal menghapus listing.' });
    } finally {
      setDeleteTarget(null);
      setDeleteConfirmText('');
    }
  };

  const matchedProject = projects.find(
    (p) => p.name.toLowerCase() === form.projectName.trim().toLowerCase(),
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm border border-slate-200">
        <div>
          <h2 className="text-lg font-extrabold text-[#082c78]">Manajemen Listing Properti</h2>
          <p className="text-xs text-slate-500">
            Alur status wajib: DRAFT &rarr; APPROVED &rarr; PUBLISHED &rarr; ARCHIVED. Hapus permanen
            hanya dari DRAFT atau ARCHIVED.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-[#126bff] px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-[#082c78]"
        >
          <Plus className="h-4 w-4" />
          Tambah Listing
        </button>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-sm font-semibold ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-3.5 shadow-sm border border-slate-200">
        <div className="flex flex-wrap gap-1.5">
          {(['ALL', 'DRAFT', 'APPROVED', 'PUBLISHED', 'ARCHIVED'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                statusFilter === st
                  ? 'bg-[#082c78] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st === 'ALL' ? 'Semua' : st}
            </button>
          ))}
        </div>

        <div className="relative min-w-[240px]">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari kode, proyek, tipe, agen..."
            className="w-full rounded-xl border border-slate-200 py-1.5 pl-9 pr-3 text-sm outline-none focus:border-[#126bff]"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Unit & Proyek</th>
                <th className="px-4 py-3">Harga & Pembayaran</th>
                <th className="px-4 py-3">Agen PIC</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    Memuat data listing...
                  </td>
                </tr>
              ) : listings.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    Belum ada listing untuk filter ini.
                  </td>
                </tr>
              ) : (
                listings.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100 border border-slate-200">
                          {item.photos[0] ? (
                            <img
                              src={item.photos[0].photoUrl}
                              alt={item.titleType}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-[10px] text-slate-400">
                              No Foto
                            </div>
                          )}
                        </div>
                        <div>
                          <div className="font-bold text-[#101e50]">
                            {item.titleType}{' '}
                            <span className="text-xs font-normal text-slate-400">
                              ({item.listingCode})
                            </span>
                          </div>
                          <div className="text-xs text-slate-600">
                            {item.project.name}
                            {item.cluster ? ` • ${item.cluster.name}` : ''} — {item.project.location}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {item.propertyCategory} • {item.transactionType} •{' '}
                            {item.photos.length} foto
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-[#082c78]">{formatRupiah(item.basePrice)}</div>
                      <div className="text-xs text-slate-500">
                        {item.isPriceConfirmed ? '✓ Harga terkonfirmasi' : '⚠ Harga belum konfirmasi'}
                      </div>
                      {item.isPromo && (
                        <span className="mt-1 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                          PROMO
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-800">{item.agent.fullName}</div>
                      <div className="text-xs text-slate-500">{item.agent.teamName}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-bold ${STATUS_BADGE[item.adminStatus]}`}
                      >
                        {item.adminStatus}
                      </span>
                      <div className="mt-1 text-[11px] font-semibold text-slate-500">
                        Unit: {item.availabilityStatus}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        {item.adminStatus === 'DRAFT' && (
                          <button
                            type="button"
                            onClick={() => handleStatusTransition(item, 'APPROVED')}
                            title="Approve Listing"
                            className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700 hover:bg-amber-100"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                          </button>
                        )}
                        {item.adminStatus === 'APPROVED' && (
                          <button
                            type="button"
                            onClick={() => handleStatusTransition(item, 'PUBLISHED')}
                            title="Publish ke Website"
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                          >
                            <Eye className="h-3.5 w-3.5" /> Publish
                          </button>
                        )}
                        {(item.adminStatus === 'PUBLISHED' || item.adminStatus === 'APPROVED') && (
                          <button
                            type="button"
                            onClick={() => handleStatusTransition(item, 'ARCHIVED')}
                            title="Arsipkan"
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-200"
                          >
                            <Archive className="h-3.5 w-3.5" /> Arsip
                          </button>
                        )}
                        {item.adminStatus === 'ARCHIVED' && (
                          <button
                            type="button"
                            onClick={() => handleStatusTransition(item, 'DRAFT')}
                            title="Kembalikan ke Draft"
                            className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700 hover:bg-blue-100"
                          >
                            <RotateCcw className="h-3.5 w-3.5" /> Draft
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          <Edit3 className="h-3.5 w-3.5" /> Edit
                        </button>
                        {(item.adminStatus === 'DRAFT' || item.adminStatus === 'ARCHIVED') && (
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteTarget(item);
                              setDeleteConfirmText('');
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Hapus
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Create/Edit Listing */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-extrabold text-[#082c78]">
                {form.id ? `Edit Listing (${form.listingCode})` : 'Tambah Listing Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-sm">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Nama Proyek *
                  </label>
                  <input
                    list="project-options"
                    required
                    value={form.projectName}
                    onChange={(e) => handleProjectNameChange(e.target.value)}
                    placeholder="Contoh: CitraLand Gama City"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#126bff]"
                  />
                  <datalist id="project-options">
                    {projects.map((p) => (
                      <option key={p.id} value={p.name} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Lokasi Proyek *
                  </label>
                  <input
                    required
                    value={form.projectLocation}
                    onChange={(e) => setForm({ ...form, projectLocation: e.target.value })}
                    placeholder="Contoh: Medan"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#126bff]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Cluster (Opsional)
                  </label>
                  <input
                    list="cluster-options"
                    value={form.clusterName}
                    onChange={(e) => setForm({ ...form, clusterName: e.target.value })}
                    placeholder="Contoh: Dempsey"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#126bff]"
                  />
                  <datalist id="cluster-options">
                    {(matchedProject?.clusters || []).map((c) => (
                      <option key={c.id} value={c.name} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Nama Tipe / Judul Unit *
                  </label>
                  <input
                    required
                    value={form.titleType}
                    onChange={(e) => setForm({ ...form, titleType: e.target.value })}
                    placeholder="Contoh: Tipe Amethyst 8x15"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#126bff]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Kategori Properti
                  </label>
                  <select
                    value={form.propertyCategory}
                    onChange={(e) => setForm({ ...form, propertyCategory: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#126bff]"
                  >
                    <option value="Rumah">Rumah</option>
                    <option value="Ruko">Ruko</option>
                    <option value="Apartemen">Apartemen</option>
                    <option value="Kavling">Kavling</option>
                    <option value="Gudang">Gudang</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Agen PIC *
                  </label>
                  <select
                    required
                    value={form.agentId}
                    onChange={(e) => setForm({ ...form, agentId: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#126bff]"
                  >
                    <option value="">Pilih Agen</option>
                    {agents.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.fullName} ({a.teamName})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Harga Dasar (Rp) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={form.basePrice}
                    onChange={(e) => setForm({ ...form, basePrice: e.target.value })}
                    placeholder="Contoh: 1500000000"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#126bff]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Transaksi & Ketersediaan
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={form.transactionType}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          transactionType: e.target.value as 'SALE' | 'RENT',
                        })
                      }
                      className="w-1/2 rounded-xl border border-slate-200 px-2 py-2"
                    >
                      <option value="SALE">Jual</option>
                      <option value="RENT">Sewa</option>
                    </select>
                    <select
                      value={form.availabilityStatus}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          availabilityStatus: e.target.value as AvailStatus,
                        })
                      }
                      className="w-1/2 rounded-xl border border-slate-200 px-2 py-2"
                    >
                      <option value="AVAILABLE">AVAILABLE</option>
                      <option value="SOLD">SOLD</option>
                      <option value="RENTED">RENTED</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Dimensi</label>
                  <input
                    value={form.landDimension}
                    onChange={(e) => setForm({ ...form, landDimension: e.target.value })}
                    placeholder="8x15"
                    className="w-full rounded-xl border border-slate-200 px-3 py-1.5"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">LT (m²)</label>
                  <input
                    type="number"
                    value={form.landArea}
                    onChange={(e) => setForm({ ...form, landArea: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-1.5"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">LB (m²)</label>
                  <input
                    type="number"
                    value={form.buildingArea}
                    onChange={(e) => setForm({ ...form, buildingArea: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-1.5"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">KT</label>
                  <input
                    type="number"
                    value={form.bedrooms}
                    onChange={(e) => setForm({ ...form, bedrooms: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-1.5"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">KM</label>
                  <input
                    type="number"
                    value={form.bathrooms}
                    onChange={(e) => setForm({ ...form, bathrooms: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-1.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Metode Pembayaran
                  </label>
                  <div className="flex gap-2">
                    {['CASH', 'KPR', 'INSTALLMENT'].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => togglePaymentMethod(m)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                          form.paymentMethods.includes(m)
                            ? 'border-[#126bff] bg-blue-50 text-[#126bff]'
                            : 'border-slate-200 text-slate-600'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Fasilitas (pisahkan dengan koma)
                  </label>
                  <input
                    value={form.facilitiesText}
                    onChange={(e) => setForm({ ...form, facilitiesText: e.target.value })}
                    placeholder="Clubhouse, One Gate System, Smart Lock"
                    className="w-full rounded-xl border border-slate-200 px-3 py-1.5"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 rounded-xl bg-slate-50 p-3">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.isPriceConfirmed}
                    onChange={(e) => setForm({ ...form, isPriceConfirmed: e.target.checked })}
                  />
                  Harga Sudah Dikonfirmasi Valid (Syarat Approve)
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.isPromo}
                    onChange={(e) => setForm({ ...form, isPromo: e.target.checked })}
                  />
                  Aktifkan Label Promo
                </label>
              </div>

              {form.isPromo && (
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Detail Promo</label>
                  <input
                    value={form.promoDetails}
                    onChange={(e) => setForm({ ...form, promoDetails: e.target.value })}
                    placeholder="Contoh: Free BPHTB + Canopy + AC"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
              )}

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">
                    Foto Properti ({form.photoUrls.length}/10)
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#126bff] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#082c78]">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingPhotos ? 'Mengupload...' : 'Upload WebP'}
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      disabled={uploadingPhotos}
                      onChange={(e) => handleUploadPhotos(e.target.files)}
                      className="hidden"
                    />
                  </label>
                </div>
                {form.photoUrls.length > 0 && (
                  <div className="mt-2 grid grid-cols-5 gap-2">
                    {form.photoUrls.map((url, idx) => (
                      <div key={`${url}-${idx}`} className="relative h-16 overflow-hidden rounded-lg border">
                        <img src={url} alt="" className="h-full w-full object-cover" />
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              photoUrls: prev.photoUrls.filter((_, i) => i !== idx),
                            }))
                          }
                          className="absolute right-1 top-1 rounded-full bg-rose-600 p-0.5 text-white"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#082c78] px-5 py-2 text-xs font-bold text-white hover:bg-[#126bff] disabled:opacity-60"
                >
                  {saving ? 'Menyimpan...' : form.id ? 'Simpan Perubahan' : 'Buat Listing'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Double Confirmation Delete Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-base font-extrabold text-rose-700">
              Konfirmasi Hapus Permanen
            </h3>
            <p className="mt-2 text-xs text-slate-600">
              Tindakan ini tidak dapat dibatalkan dan akan tercatat di Audit Log. Ketik kode listing{' '}
              <span className="font-bold text-slate-900">{deleteTarget.listingCode}</span> untuk
              melanjutkan:
            </p>
            <input
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder={deleteTarget.listingCode}
              className="mt-3 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-rose-500"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleteConfirmText !== deleteTarget.listingCode}
                onClick={handlePermanentDelete}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-40"
              >
                Hapus Permanen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

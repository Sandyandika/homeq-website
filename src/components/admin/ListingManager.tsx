'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Archive,
  Building2,
  Check,
  CheckCircle2,
  Edit3,
  Eye,
  FileText,
  Home,
  Image as ImageIcon,
  Plus,
  Search,
  Trash2,
  TrendingUp,
  Upload,
  X,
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
  photoUrl?: string | null;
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
  DRAFT: 'bg-amber-50 text-amber-700 border-amber-200/80',
  APPROVED: 'bg-blue-50 text-blue-700 border-blue-200/80',
  PUBLISHED: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
  ARCHIVED: 'bg-rose-50 text-rose-700 border-rose-200/80',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'HQ';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getAvatarTint(name: string): string {
  const tones = [
    'bg-blue-100 text-blue-700',
    'bg-emerald-100 text-emerald-700',
    'bg-violet-100 text-violet-700',
    'bg-amber-100 text-amber-700',
    'bg-rose-100 text-rose-700',
    'bg-cyan-100 text-cyan-700',
  ];
  let sum = 0;
  for (let i = 0; i < name.length; i++) sum += name.charCodeAt(i);
  return tones[sum % tones.length];
}

function formatAvailabilityLabel(status: AvailStatus): string {
  if (status === 'SOLD') return 'Sold';
  if (status === 'RENTED') return 'Rented';
  return 'Available';
}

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
  const [deleteStep, setDeleteStep] = useState<1 | 2>(1);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [listRes, metaRes] = await Promise.all([
        fetch('/api/admin/listings'),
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
  }, []);

  const counts = useMemo(() => {
    const draft = listings.filter((l) => l.adminStatus === 'DRAFT').length;
    const approved = listings.filter((l) => l.adminStatus === 'APPROVED').length;
    const published = listings.filter((l) => l.adminStatus === 'PUBLISHED').length;
    const archived = listings.filter((l) => l.adminStatus === 'ARCHIVED').length;
    const total = listings.length;
    return { total, draft, approved, published, archived };
  }, [listings]);

  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return listings.filter((item) => {
      if (statusFilter !== 'ALL' && item.adminStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        item.listingCode.toLowerCase().includes(q) ||
        item.titleType.toLowerCase().includes(q) ||
        item.project.name.toLowerCase().includes(q) ||
        item.project.location.toLowerCase().includes(q) ||
        (item.cluster?.name || '').toLowerCase().includes(q) ||
        item.agent.fullName.toLowerCase().includes(q)
      );
    });
  }, [listings, statusFilter, searchQuery]);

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
      setDeleteStep(1);
    }
  };

  const matchedProject = projects.find(
    (p) => p.name.toLowerCase() === form.projectName.trim().toLowerCase(),
  );

  const draftPercent =
    counts.total > 0 ? Math.round((counts.draft / counts.total) * 100) : 0;
  const publishedPercent =
    counts.total > 0 ? Math.round((counts.published / counts.total) * 100) : 0;
  const archivedPercent =
    counts.total > 0 ? Math.round((counts.archived / counts.total) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* Integrated Header + Search + Primary CTA */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#0f172a] sm:text-[28px]">
            Manajemen Listing Properti
          </h1>
          <div className="mt-2 inline-flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-200/60 px-2.5 py-1 text-[10px] font-bold tracking-wider text-slate-600 uppercase">
            <span>DRAFT</span>
            <span className="text-slate-400">→</span>
            <span>APPROVED</span>
            <span className="text-slate-400">→</span>
            <span>PUBLISHED</span>
            <span className="text-slate-400">→</span>
            <span>ARCHIVED</span>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative min-w-[260px] flex-1 sm:w-[300px]">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kode, proyek, tipe, agen..."
              className="w-full rounded-xl border border-slate-200/90 bg-white py-2.5 pr-4 pl-10 text-xs font-medium text-slate-800 shadow-xs transition outline-none placeholder:text-slate-400 focus:border-[#2563eb] focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#2563eb] px-4 py-2.5 text-xs font-bold text-white shadow-sm shadow-blue-600/20 transition hover:bg-[#1d4ed8]"
          >
            <Plus className="h-4 w-4" />
            Tambah Listing
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-2.5 text-xs font-semibold ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="rounded p-0.5 opacity-70 hover:opacity-100"
            aria-label="Tutup pesan"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* 4-Column Modular Bento KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Card 1: Total Listing */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-blue-50 text-[#2563eb]">
                  <Building2 className="h-3.5 w-3.5" />
                </span>
                Total Listing
              </div>
              <div className="mt-3 text-3xl font-extrabold tracking-tight text-[#0f172a]">
                {counts.total.toLocaleString('id-ID')}
              </div>
            </div>
            <svg
              viewBox="0 0 96 42"
              className="mt-2 h-11 w-24 shrink-0 overflow-visible"
              aria-hidden="true"
            >
              <path
                d="M4 34 C18 32, 24 22, 38 24 C50 26, 56 14, 70 16 C80 17, 86 9, 92 6"
                fill="none"
                stroke="#2563eb"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <circle cx="92" cy="6" r="4" fill="#1e3a8a" stroke="#dbeafe" strokeWidth="2.5" />
            </svg>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
              <TrendingUp className="h-3 w-3" />
              {counts.published} aktif tayang
            </span>
          </div>
        </div>

        {/* Card 2: Draft Unit */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                <FileText className="h-3.5 w-3.5" />
              </span>
              Draft Unit
            </div>
            <div className="mt-3 text-3xl font-extrabold tracking-tight text-[#0f172a]">
              {counts.draft.toLocaleString('id-ID')}
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2.5">
            <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-amber-700">
              <AlertCircle className="h-3.5 w-3.5 text-amber-500" />
              {counts.draft > 0 ? 'Review Needed' : 'Semua aman'}
            </span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-amber-400 transition-all"
                style={{ width: `${Math.max(counts.draft > 0 ? 12 : 0, draftPercent)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Card 3: Published Unit */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                  <TrendingUp className="h-3.5 w-3.5" />
                </span>
                Published Unit
              </div>
              <div className="mt-3 text-3xl font-extrabold tracking-tight text-[#0f172a]">
                {counts.published.toLocaleString('id-ID')}
              </div>
            </div>
            <div className="mt-6 flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              <span className="text-[11px] font-bold text-slate-500">{publishedPercent}%</span>
            </div>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-[#2563eb] transition-all"
              style={{ width: `${publishedPercent}%` }}
            />
          </div>
        </div>

        {/* Card 4: Archived (Sold/Rented) */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-rose-50 text-rose-500">
                <Home className="h-3.5 w-3.5" />
              </span>
              Archived (Sold/Rented)
            </div>
            <div className="mt-3 text-3xl font-extrabold tracking-tight text-[#0f172a]">
              {counts.archived.toLocaleString('id-ID')}
            </div>
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
            <TrendingUp className="h-3 w-3 text-slate-400" />
            <span>Rasio arsip: {archivedPercent}% dari total listing</span>
          </div>
        </div>
      </div>

      {/* Card-Based Hybrid Data Panel */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)] sm:p-5">
        {/* Status Filter Pill Tabs with Counts */}
        <div className="mb-4 flex flex-wrap items-center gap-2 border-b border-slate-100 pb-3.5">
          {(
            [
              { key: 'ALL', label: 'Semua', count: counts.total },
              { key: 'DRAFT', label: 'Draft', count: counts.draft },
              { key: 'APPROVED', label: 'Approved', count: counts.approved },
              { key: 'PUBLISHED', label: 'Published', count: counts.published },
              { key: 'ARCHIVED', label: 'Archived', count: counts.archived },
            ] as const
          ).map((tab) => {
            const active = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'bg-[#eff6ff] text-[#2563eb] ring-1 ring-blue-100'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                    active
                      ? 'bg-[#2563eb] text-white'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {tab.count.toLocaleString('id-ID')}
                </span>
              </button>
            );
          })}
        </div>

        {/* Column Header Row (Desktop) */}
        <div className="mb-2.5 hidden grid-cols-[minmax(0,2.3fr)_minmax(0,1.25fr)_minmax(0,1.2fr)_minmax(0,0.9fr)_minmax(0,1.35fr)] items-center gap-4 px-4 text-[10px] font-bold tracking-[0.06em] text-slate-400 uppercase lg:grid">
          <div>Unit & Proyek</div>
          <div>Harga & Pembayaran</div>
          <div>Agen PIC</div>
          <div>Status</div>
          <div className="text-right">Aksi</div>
        </div>

        {/* Card-Based Rows */}
        {loading ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-10 text-center text-sm font-medium text-slate-500">
            Memuat data listing...
          </div>
        ) : filteredListings.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-10 text-center text-sm font-medium text-slate-500">
            Belum ada listing untuk filter atau kata kunci ini.
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredListings.map((item) => (
              <div
                key={item.id}
                className="grid grid-cols-1 items-center gap-3.5 rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.02)] transition hover:border-blue-200 hover:shadow-[0_6px_20px_rgba(15,23,42,0.05)] lg:grid-cols-[minmax(0,2.3fr)_minmax(0,1.25fr)_minmax(0,1.2fr)_minmax(0,0.9fr)_minmax(0,1.35fr)] lg:gap-4"
              >
                {/* Unit & Proyek */}
                <div className="flex min-w-0 items-center gap-3.5">
                  <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-xl border border-slate-200/80 bg-slate-100">
                    {item.photos[0] ? (
                      <img
                        src={item.photos[0].photoUrl}
                        alt={item.titleType}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center gap-0.5 text-slate-400">
                        <ImageIcon className="h-4 w-4" />
                        <span className="text-[9px] font-medium">No Foto</span>
                      </div>
                    )}
                    <span className="absolute bottom-1 left-1 inline-flex items-center gap-1 rounded-md bg-slate-900/70 px-1.5 py-0.5 text-[9px] font-semibold text-white backdrop-blur-xs">
                      <ImageIcon className="h-2.5 w-2.5" />
                      {item.photos.length} Foto
                    </span>
                  </div>

                  <div className="min-w-0">
                    <div className="truncate text-[13.5px] font-bold text-[#0f172a]">
                      {item.titleType}{' '}
                      <span className="text-[11px] font-medium text-slate-400">
                        ({item.listingCode})
                      </span>
                    </div>
                    <div className="mt-0.5 truncate text-xs text-slate-500">
                      {item.project.name}
                      {item.cluster ? ` • ${item.cluster.name}` : ''} •{' '}
                      {item.project.location}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-slate-400">
                      <span>
                        {item.propertyCategory} • {item.transactionType}
                      </span>
                      {item.isPromo && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.2 text-[9px] font-extrabold text-amber-800 uppercase">
                          Promo
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Harga & Pembayaran */}
                <div className="min-w-0">
                  <div className="text-[13.5px] font-extrabold text-[#0f172a]">
                    {formatRupiah(item.basePrice)}
                    {item.transactionType === 'RENT' && (
                      <span className="text-xs font-semibold text-slate-500">
                        {item.rentPeriod === 'MONTHLY' ? ' / bln' : ' / thn'}
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-slate-500">
                    {item.isPriceConfirmed ? (
                      <>
                        <Check className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                        <span>Harga terkonfirmasi</span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                        <span>Harga belum konfirmasi</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Agen PIC */}
                <div className="flex min-w-0 items-center gap-2.5">
                  {item.agent.photoUrl ? (
                    <img
                      src={item.agent.photoUrl}
                      alt={item.agent.fullName}
                      className="h-8 w-8 shrink-0 rounded-full border border-slate-200 object-cover"
                    />
                  ) : (
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold ${getAvatarTint(
                        item.agent.fullName
                      )}`}
                    >
                      {getInitials(item.agent.fullName)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-[#0f172a]">
                      {item.agent.fullName}
                    </div>
                    <div className="truncate text-[11px] text-slate-500">
                      {item.agent.teamName}
                    </div>
                  </div>
                </div>

                {/* Status */}
                <div className="flex flex-row items-center gap-2 lg:flex-col lg:items-start lg:gap-1">
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide uppercase ${STATUS_BADGE[item.adminStatus]}`}
                  >
                    {item.adminStatus}
                  </span>
                  <div className="text-[11px] font-medium text-slate-500">
                    Unit: {formatAvailabilityLabel(item.availabilityStatus)}
                  </div>
                </div>

                {/* Aksi */}
                <div className="flex flex-wrap items-center gap-1.5 lg:justify-end">
                  {item.adminStatus === 'DRAFT' && (
                    <button
                      type="button"
                      onClick={() => handleStatusTransition(item, 'APPROVED')}
                      title="Approve Listing"
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-blue-200 bg-blue-50/70 px-2.5 py-1.5 text-[11px] font-bold text-[#2563eb] transition hover:bg-blue-100"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                    </button>
                  )}
                  {item.adminStatus === 'APPROVED' && (
                    <button
                      type="button"
                      onClick={() => handleStatusTransition(item, 'PUBLISHED')}
                      title="Publish ke Website"
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 transition hover:bg-emerald-100"
                    >
                      <Eye className="h-3.5 w-3.5" /> Publish
                    </button>
                  )}
                  {item.adminStatus === 'PUBLISHED' && (
                    <button
                      type="button"
                      onClick={() => handleStatusTransition(item, 'ARCHIVED')}
                      title="Arsipkan"
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 transition hover:bg-slate-100"
                    >
                      <Archive className="h-3.5 w-3.5" /> Arsip
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                  >
                    <Edit3 className="h-3.5 w-3.5 text-slate-500" /> Edit
                  </button>
                  {(item.adminStatus === 'DRAFT' || item.adminStatus === 'ARCHIVED') && (
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteTarget(item);
                        setDeleteConfirmText('');
                        setDeleteStep(1);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-200/80 bg-rose-50/70 px-2.5 py-1.5 text-[11px] font-bold text-rose-600 transition hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Hapus
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Create/Edit Listing */}
      {modalOpen && (
        <div className="animate-modal-fade fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]">
          <div className="animate-modal-scale max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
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
        <div className="animate-modal-fade fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-[2px]">
          <div className="animate-modal-scale w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-base font-extrabold text-rose-700">
              {deleteStep === 1
                ? 'Konfirmasi Hapus Permanen (Tahap 1/2)'
                : 'Konfirmasi Akhir Hapus Permanen (Tahap 2/2)'}
            </h3>
            {deleteStep === 1 ? (
              <>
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
                    onClick={() => {
                      setDeleteTarget(null);
                      setDeleteStep(1);
                    }}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={deleteConfirmText !== deleteTarget.listingCode}
                    onClick={() => setDeleteStep(2)}
                    className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-40"
                  >
                    Lanjutkan
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="mt-2 text-xs text-slate-600">
                  Anda akan menghapus permanen listing{' '}
                  <span className="font-bold text-slate-900">{deleteTarget.listingCode}</span>.
                  Data yang dihapus tidak dapat dipulihkan kembali. Lanjutkan penghapusan?
                </p>
                <div className="mt-4 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setDeleteStep(1)}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
                  >
                    Kembali
                  </button>
                  <button
                    type="button"
                    onClick={handlePermanentDelete}
                    className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
                  >
                    Ya, Hapus Permanen
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  Building2,
  LogOut,
  Plus,
  RefreshCw,
  Save,
  Trophy,
  UserCircle,
  X,
} from "lucide-react";
import type {
  AdminListingStatus,
  AvailabilityStatus,
  RankingCategory,
  TransactionType,
} from "@prisma/client";
import type {
  RankingAgentSummary,
  RankingLeaderboardEntry,
  RankingLeaderboards,
} from "@/lib/rankings";

interface AgentDashboardClientProps {
  viewerName: string;
}

type TabKey = "rankings" | "listings" | "profile";

interface AgentProfileSummary {
  id?: number;
  agentCode: string;
  fullName: string;
  teamName: string;
  whatsappNumber?: string;
  photoUrl: string | null;
}

interface RankingsResponse {
  leaderboards: RankingLeaderboards;
  agentProfile: AgentProfileSummary | null;
  filters?: {
    periods: string[];
    teams: string[];
  };
  error?: string;
}

interface ProjectOption {
  id: number;
  name: string;
  location: string;
}

interface AgentListingItem {
  id: number;
  listingCode: string;
  titleType: string;
  propertyCategory: string;
  transactionType: TransactionType;
  basePrice: number;
  landArea: number | null;
  buildingArea: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  availabilityStatus: AvailabilityStatus;
  adminStatus: AdminListingStatus;
  notes: string | null;
  updatedAt: string;
  project: ProjectOption;
}

const CATEGORY_META: Record<
  RankingCategory,
  { title: string; description: string; unit: string; color: string }
> = {
  BEST_LISTING: {
    title: "Best Listing",
    description: "Pencapaian listing",
    unit: "listing",
    color: "border-blue-200 bg-blue-50 text-blue-800",
  },
  BEST_UNIT: {
    title: "Best Unit",
    description: "Unit terjual atau tersewa",
    unit: "unit",
    color: "border-cyan-200 bg-cyan-50 text-cyan-800",
  },
  BEST_ACHIEVEMENT: {
    title: "Best Achievement",
    description: "Nilai pencapaian",
    unit: "currency",
    color: "border-amber-200 bg-amber-50 text-amber-800",
  },
  BEST_SELLING: {
    title: "Best Selling",
    description: "Nilai penjualan",
    unit: "currency",
    color: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
};

const EMPTY_LEADERBOARDS: RankingLeaderboards = {
  BEST_LISTING: [],
  BEST_UNIT: [],
  BEST_ACHIEVEMENT: [],
  BEST_SELLING: [],
};

const ADMIN_STATUS_LABEL: Record<AdminListingStatus, string> = {
  DRAFT: "Draft",
  APPROVED: "Disetujui",
  PUBLISHED: "Tayang",
  ARCHIVED: "Arsip",
};

const ADMIN_STATUS_CLASS: Record<AdminListingStatus, string> = {
  DRAFT: "bg-amber-50 text-amber-800 border-amber-200",
  APPROVED: "bg-blue-50 text-blue-800 border-blue-200",
  PUBLISHED: "bg-emerald-50 text-emerald-800 border-emerald-200",
  ARCHIVED: "bg-slate-100 text-slate-600 border-slate-200",
};

function formatCurrency(value: number): string {
  return `Rp ${new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(value)}`;
}

function formatMetric(category: RankingCategory, value: number): string {
  const formatted = new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(value);

  return CATEGORY_META[category].unit === "currency"
    ? `Rp ${formatted}`
    : `${formatted} ${CATEGORY_META[category].unit}`;
}

function AgentAvatar({ agent }: { agent: RankingAgentSummary }) {
  if (agent.photoUrl) {
    return (
      <Image
        src={agent.photoUrl}
        alt={`Foto ${agent.fullName}`}
        width={44}
        height={44}
        className="h-11 w-11 rounded-full object-cover"
      />
    );
  }

  const initials = agent.fullName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <div
      aria-hidden="true"
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-600"
    >
      {initials}
    </div>
  );
}

export default function AgentDashboardClient({
  viewerName,
}: AgentDashboardClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabKey>("rankings");
  const [loggingOut, setLoggingOut] = useState(false);

  // Rankings state
  const [leaderboards, setLeaderboards] =
    useState<RankingLeaderboards>(EMPTY_LEADERBOARDS);
  const [agentProfile, setAgentProfile] =
    useState<AgentProfileSummary | null>(null);
  const [periodOptions, setPeriodOptions] = useState<string[]>([]);
  const [teamOptions, setTeamOptions] = useState<string[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState("");
  const [selectedTeam, setSelectedTeam] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Listings state
  const [listings, setListings] = useState<AgentListingItem[]>([]);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [listingsLoaded, setListingsLoaded] = useState(false);
  const [listingsLoading, setListingsLoading] = useState(false);
  const [listingsError, setListingsError] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [submittingListing, setSubmittingListing] = useState(false);
  const [listingForm, setListingForm] = useState({
    projectId: "",
    titleType: "",
    propertyCategory: "Rumah",
    transactionType: "SALE" as TransactionType,
    basePrice: "",
    landArea: "",
    buildingArea: "",
    bedrooms: "",
    bathrooms: "",
    notes: "",
  });

  // Profile form state
  const [profileForm, setProfileForm] = useState({
    fullName: "",
    teamName: "",
    whatsappNumber: "",
    photoUrl: "",
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  const loadRankings = useCallback(
    async (period = selectedPeriod, team = selectedTeam) => {
      setLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams();
        if (period) params.set("period", period);
        if (team) params.set("team", team);
        const query = params.toString();

        const response = await fetch(
          `/api/agent/rankings${query ? `?${query}` : ""}`,
          { cache: "no-store" }
        );
        const data: RankingsResponse = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Gagal memuat peringkat agen.");
        }

        setLeaderboards(data.leaderboards);
        setAgentProfile(data.agentProfile);
        if (data.filters) {
          setPeriodOptions(data.filters.periods);
          setTeamOptions(data.filters.teams);
        }
        if (data.agentProfile) {
          setProfileForm({
            fullName: data.agentProfile.fullName,
            teamName: data.agentProfile.teamName,
            whatsappNumber: data.agentProfile.whatsappNumber || "",
            photoUrl: data.agentProfile.photoUrl || "",
          });
        }
      } catch (loadError) {
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Gagal memuat peringkat agen."
        );
      } finally {
        setLoading(false);
      }
    },
    [selectedPeriod, selectedTeam]
  );

  const loadListings = useCallback(async () => {
    setListingsLoading(true);
    setListingsError(null);
    try {
      const response = await fetch("/api/agent/listings", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Gagal memuat daftar listing.");
      }
      setListings(data.listings || []);
      setProjects(data.projects || []);
      setListingsLoaded(true);
    } catch (loadError) {
      setListingsError(
        loadError instanceof Error
          ? loadError.message
          : "Gagal memuat daftar listing."
      );
    } finally {
      setListingsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRankings("", "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (activeTab === "listings" && !listingsLoaded) {
      void loadListings();
    }
  }, [activeTab, listingsLoaded, loadListings]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  const handleCreateListing = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmittingListing(true);
    setListingsError(null);

    try {
      const response = await fetch("/api/agent/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: Number(listingForm.projectId),
          titleType: listingForm.titleType,
          propertyCategory: listingForm.propertyCategory,
          transactionType: listingForm.transactionType,
          basePrice: Number(listingForm.basePrice),
          landArea: listingForm.landArea ? Number(listingForm.landArea) : undefined,
          buildingArea: listingForm.buildingArea
            ? Number(listingForm.buildingArea)
            : undefined,
          bedrooms: listingForm.bedrooms ? Number(listingForm.bedrooms) : undefined,
          bathrooms: listingForm.bathrooms
            ? Number(listingForm.bathrooms)
            : undefined,
          notes: listingForm.notes,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Gagal menambahkan listing.");
      }

      setListings((prev) => [data.listing, ...prev]);
      setShowAddForm(false);
      setListingForm({
        projectId: "",
        titleType: "",
        propertyCategory: "Rumah",
        transactionType: "SALE",
        basePrice: "",
        landArea: "",
        buildingArea: "",
        bedrooms: "",
        bathrooms: "",
        notes: "",
      });
    } catch (submitError) {
      setListingsError(
        submitError instanceof Error
          ? submitError.message
          : "Gagal menambahkan listing."
      );
    } finally {
      setSubmittingListing(false);
    }
  };

  const handleAvailabilityChange = async (
    listingId: number,
    availabilityStatus: AvailabilityStatus
  ) => {
    setListingsError(null);
    try {
      const response = await fetch(`/api/agent/listings/${listingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ availabilityStatus }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Gagal memperbarui status ketersediaan.");
      }
      setListings((prev) =>
        prev.map((item) =>
          item.id === listingId
            ? { ...item, availabilityStatus: data.listing.availabilityStatus }
            : item
        )
      );
    } catch (patchError) {
      setListingsError(
        patchError instanceof Error
          ? patchError.message
          : "Gagal memperbarui status ketersediaan."
      );
    }
  };

  const handleSaveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    setProfileSaving(true);
    setProfileMessage(null);
    setProfileError(null);

    try {
      const response = await fetch("/api/agent/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profileForm),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Gagal menyimpan profil agen.");
      }

      setAgentProfile(data.profile);
      setProfileMessage("Profil agen berhasil diperbarui.");
      void loadRankings(selectedPeriod, selectedTeam);
    } catch (saveError) {
      setProfileError(
        saveError instanceof Error
          ? saveError.message
          : "Gagal menyimpan profil agen."
      );
    } finally {
      setProfileSaving(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="bg-[#082c78] text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div>
            <Link
              href="/"
              className="text-xs font-extrabold tracking-[0.18em] text-cyan-300"
            >
              HOMEQ BY TIMES PROPERTY
            </Link>
            <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
              Dashboard Agen
            </h1>
            <p className="mt-2 text-sm text-blue-100">
              Halo, {viewerName}. Pantau peringkat, kelola listing milik Anda,
              dan perbarui profil agen.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto">
            {activeTab === "rankings" && (
              <button
                type="button"
                onClick={() => void loadRankings(selectedPeriod, selectedTeam)}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/30 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                {loading ? "Memuat..." : "Muat ulang"}
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={loggingOut}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/25 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              {loggingOut ? "Keluar..." : "Logout"}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <nav
          aria-label="Navigasi dashboard agen"
          className="flex flex-wrap gap-2 border-b border-slate-200 pb-3"
        >
          <button
            type="button"
            onClick={() => setActiveTab("rankings")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
              activeTab === "rankings"
                ? "bg-[#082c78] text-white"
                : "bg-white text-slate-700 hover:bg-slate-100"
            }`}
          >
            <Trophy className="h-4 w-4" aria-hidden="true" />
            Peringkat
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("listings")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
              activeTab === "listings"
                ? "bg-[#082c78] text-white"
                : "bg-white text-slate-700 hover:bg-slate-100"
            }`}
          >
            <Building2 className="h-4 w-4" aria-hidden="true" />
            Listing Saya
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("profile")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
              activeTab === "profile"
                ? "bg-[#082c78] text-white"
                : "bg-white text-slate-700 hover:bg-slate-100"
            }`}
          >
            <UserCircle className="h-4 w-4" aria-hidden="true" />
            Profil Saya
          </button>
        </nav>

        {!loading && !error && !agentProfile && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Akun Anda belum terhubung dengan profil agen. Hubungi Admin agar
            peringkat pribadi, listing, dan profil dapat digunakan.
          </div>
        )}

        {activeTab === "rankings" && (
          <div className="space-y-8">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
              >
                {error}
              </div>
            )}

            <section
              aria-label="Ringkasan peringkat pribadi"
              className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
            >
              {(Object.keys(CATEGORY_META) as RankingCategory[]).map(
                (category) => {
                  const entries = leaderboards[category];
                  const rank = agentProfile
                    ? entries.findIndex(
                        (entry) => entry.agentCode === agentProfile.agentCode
                      ) + 1
                    : 0;
                  const ownEntry = rank > 0 ? entries[rank - 1] : null;

                  return (
                    <article
                      key={category}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-bold text-slate-600">
                            {CATEGORY_META[category].title}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {CATEGORY_META[category].description}
                          </p>
                        </div>
                        <span
                          className={`rounded-lg border p-2 ${CATEGORY_META[category].color}`}
                        >
                          <Trophy className="h-4 w-4" aria-hidden="true" />
                        </span>
                      </div>
                      <p className="mt-5 text-2xl font-extrabold text-[#082c78]">
                        {loading ? "—" : rank > 0 ? `#${rank}` : "—"}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {ownEntry
                          ? formatMetric(category, ownEntry.totalValue)
                          : "Peringkat pribadi belum tersedia"}
                      </p>
                    </article>
                  );
                }
              )}
            </section>

            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">
                  Peringkat seluruh agen
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Filter berdasarkan periode atau tim untuk melihat performa.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <select
                  aria-label="Filter periode"
                  value={selectedPeriod}
                  onChange={(e) => {
                    const value = e.target.value;
                    setSelectedPeriod(value);
                    void loadRankings(value, selectedTeam);
                  }}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
                >
                  <option value="">Semua periode</option>
                  {periodOptions.map((period) => (
                    <option key={period} value={period}>
                      {period}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter tim"
                  value={selectedTeam}
                  onChange={(e) => {
                    const value = e.target.value;
                    setSelectedTeam(value);
                    void loadRankings(selectedPeriod, value);
                  }}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
                >
                  <option value="">Semua tim</option>
                  {teamOptions.map((team) => (
                    <option key={team} value={team}>
                      {team}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <section className="grid gap-6 xl:grid-cols-2">
              {(Object.keys(CATEGORY_META) as RankingCategory[]).map(
                (category) => {
                  const entries = leaderboards[category];

                  return (
                    <article
                      key={category}
                      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                    >
                      <div className="border-b border-slate-100 px-5 py-4">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <h3 className="font-extrabold text-slate-900">
                              {CATEGORY_META[category].title}
                            </h3>
                            <p className="mt-1 text-xs text-slate-500">
                              {CATEGORY_META[category].description}
                            </p>
                          </div>
                          <span
                            className={`rounded-full border px-3 py-1 text-xs font-bold ${CATEGORY_META[category].color}`}
                          >
                            {entries.length} agen
                          </span>
                        </div>
                      </div>

                      {entries.length === 0 ? (
                        <p className="px-5 py-8 text-center text-sm text-slate-500">
                          Belum ada data peringkat untuk filter ini.
                        </p>
                      ) : (
                        <ol className="divide-y divide-slate-100">
                          {entries.map(
                            (entry: RankingLeaderboardEntry, index) => {
                              const isCurrentAgent =
                                agentProfile?.agentCode === entry.agentCode;

                              return (
                                <li
                                  key={entry.agentId}
                                  className={`flex items-center gap-3 px-5 py-4 ${
                                    isCurrentAgent ? "bg-blue-50/70" : ""
                                  }`}
                                >
                                  <span className="w-8 shrink-0 text-center text-sm font-extrabold text-slate-500">
                                    {index + 1}
                                  </span>
                                  <AgentAvatar agent={entry} />
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-bold text-slate-900">
                                      {entry.fullName}
                                      {isCurrentAgent && (
                                        <span className="ml-2 rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800">
                                          Anda
                                        </span>
                                      )}
                                    </p>
                                    <p className="truncate text-xs text-slate-500">
                                      {entry.agentCode} · {entry.teamName}
                                    </p>
                                  </div>
                                  <p className="shrink-0 text-right text-sm font-extrabold text-slate-800">
                                    {formatMetric(category, entry.totalValue)}
                                  </p>
                                </li>
                              );
                            }
                          )}
                        </ol>
                      )}
                    </article>
                  );
                }
              )}
            </section>
          </div>
        )}

        {activeTab === "listings" && (
          <div className="space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">
                  Listing Saya
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Listing baru disimpan sebagai Draft sampai ditinjau Admin.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void loadListings()}
                  disabled={listingsLoading}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${listingsLoading ? "animate-spin" : ""}`}
                  />
                  Muat ulang
                </button>
                {agentProfile && (
                  <button
                    type="button"
                    onClick={() => setShowAddForm((prev) => !prev)}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#082c78] px-4 py-2 text-sm font-bold text-white hover:bg-[#0a3692]"
                  >
                    {showAddForm ? (
                      <>
                        <X className="h-4 w-4" />
                        Tutup
                      </>
                    ) : (
                      <>
                        <Plus className="h-4 w-4" />
                        Tambah Listing
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            {listingsError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
              >
                {listingsError}
              </div>
            )}

            {showAddForm && (
              <form
                onSubmit={(e) => void handleCreateListing(e)}
                className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-2"
              >
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Proyek
                  </label>
                  <select
                    required
                    value={listingForm.projectId}
                    onChange={(e) =>
                      setListingForm((prev) => ({
                        ...prev,
                        projectId: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="">Pilih proyek</option>
                    {projects.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.name} ({project.location})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Judul / Tipe Unit
                  </label>
                  <input
                    type="text"
                    required
                    value={listingForm.titleType}
                    onChange={(e) =>
                      setListingForm((prev) => ({
                        ...prev,
                        titleType: e.target.value,
                      }))
                    }
                    placeholder="Contoh: Tipe 45/72 Cluster A"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Kategori Properti
                  </label>
                  <input
                    type="text"
                    required
                    value={listingForm.propertyCategory}
                    onChange={(e) =>
                      setListingForm((prev) => ({
                        ...prev,
                        propertyCategory: e.target.value,
                      }))
                    }
                    placeholder="Rumah, Ruko, Apartemen"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Transaksi
                  </label>
                  <select
                    value={listingForm.transactionType}
                    onChange={(e) =>
                      setListingForm((prev) => ({
                        ...prev,
                        transactionType: e.target.value as TransactionType,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="SALE">Dijual</option>
                    <option value="RENT">Disewa</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Harga Dasar (Rp)
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={listingForm.basePrice}
                    onChange={(e) =>
                      setListingForm((prev) => ({
                        ...prev,
                        basePrice: e.target.value,
                      }))
                    }
                    placeholder="750000000"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">
                      Luas Tanah (m²)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={listingForm.landArea}
                      onChange={(e) =>
                        setListingForm((prev) => ({
                          ...prev,
                          landArea: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">
                      Luas Bangunan (m²)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={listingForm.buildingArea}
                      onChange={(e) =>
                        setListingForm((prev) => ({
                          ...prev,
                          buildingArea: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">
                      Kamar Tidur
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={listingForm.bedrooms}
                      onChange={(e) =>
                        setListingForm((prev) => ({
                          ...prev,
                          bedrooms: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">
                      Kamar Mandi
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={listingForm.bathrooms}
                      onChange={(e) =>
                        setListingForm((prev) => ({
                          ...prev,
                          bathrooms: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Catatan
                  </label>
                  <textarea
                    rows={2}
                    value={listingForm.notes}
                    onChange={(e) =>
                      setListingForm((prev) => ({
                        ...prev,
                        notes: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={submittingListing}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#082c78] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0a3692] disabled:opacity-60"
                  >
                    <Save className="h-4 w-4" />
                    {submittingListing ? "Menyimpan..." : "Simpan Draft Listing"}
                  </button>
                </div>
              </form>
            )}

            {listingsLoading ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                Memuat daftar listing...
              </div>
            ) : listings.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                Belum ada listing yang terdaftar atas profil agen Anda.
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {listings.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold text-slate-500">
                          {item.listingCode} · {item.project.name}
                        </p>
                        <h3 className="mt-1 text-base font-extrabold text-slate-900">
                          {item.titleType}
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {item.propertyCategory} ·{" "}
                          {item.transactionType === "SALE" ? "Dijual" : "Disewa"}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-bold ${ADMIN_STATUS_CLASS[item.adminStatus]}`}
                      >
                        {ADMIN_STATUS_LABEL[item.adminStatus]}
                      </span>
                    </div>
                    <p className="mt-3 text-lg font-extrabold text-[#082c78]">
                      {formatCurrency(item.basePrice)}
                    </p>
                    <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
                      <span className="text-xs font-semibold text-slate-500">
                        Ketersediaan:
                      </span>
                      <select
                        aria-label={`Ubah status ${item.titleType}`}
                        value={item.availabilityStatus}
                        onChange={(e) =>
                          void handleAvailabilityChange(
                            item.id,
                            e.target.value as AvailabilityStatus
                          )
                        }
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-700"
                      >
                        <option value="AVAILABLE">Tersedia</option>
                        <option value="SOLD">Terjual</option>
                        <option value="RENTED">Tersewa</option>
                      </select>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "profile" && (
          <section className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-extrabold text-slate-900">
              Profil Agen
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Perbarui data yang ditampilkan pada leaderboard dan listing Anda.
            </p>

            {profileError && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
              >
                {profileError}
              </div>
            )}
            {profileMessage && (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
                {profileMessage}
              </div>
            )}

            {agentProfile ? (
              <form
                onSubmit={(e) => void handleSaveProfile(e)}
                className="mt-6 space-y-4"
              >
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Kode Agen
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={agentProfile.agentCode}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={profileForm.fullName}
                    onChange={(e) =>
                      setProfileForm((prev) => ({
                        ...prev,
                        fullName: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Nama Tim
                  </label>
                  <input
                    type="text"
                    required
                    value={profileForm.teamName}
                    onChange={(e) =>
                      setProfileForm((prev) => ({
                        ...prev,
                        teamName: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Nomor WhatsApp
                  </label>
                  <input
                    type="text"
                    required
                    value={profileForm.whatsappNumber}
                    onChange={(e) =>
                      setProfileForm((prev) => ({
                        ...prev,
                        whatsappNumber: e.target.value,
                      }))
                    }
                    placeholder="08xxxxxxxxxx"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    URL Foto Profil (opsional)
                  </label>
                  <input
                    type="url"
                    value={profileForm.photoUrl}
                    onChange={(e) =>
                      setProfileForm((prev) => ({
                        ...prev,
                        photoUrl: e.target.value,
                      }))
                    }
                    placeholder="https://..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={profileSaving}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#082c78] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0a3692] disabled:opacity-60"
                  >
                    <Save className="h-4 w-4" />
                    {profileSaving ? "Menyimpan..." : "Simpan Profil"}
                  </button>
                </div>
              </form>
            ) : (
              <p className="mt-4 text-sm text-slate-500">
                Profil agen belum tersedia untuk akun ini.
              </p>
            )}
          </section>
        )}
      </div>
    </main>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Trophy } from "lucide-react";
import type { RankingCategory } from "@prisma/client";
import type {
  RankingAgentSummary,
  RankingLeaderboardEntry,
  RankingLeaderboards,
} from "@/lib/rankings";

interface AgentDashboardClientProps {
  viewerName: string;
}

interface AgentProfileSummary {
  agentCode: string;
  fullName: string;
  teamName: string;
  photoUrl: string | null;
}

interface RankingsResponse {
  leaderboards: RankingLeaderboards;
  agentProfile: AgentProfileSummary | null;
  error?: string;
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
  const [leaderboards, setLeaderboards] =
    useState<RankingLeaderboards>(EMPTY_LEADERBOARDS);
  const [agentProfile, setAgentProfile] =
    useState<AgentProfileSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRankings = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/agent/rankings", {
        cache: "no-store",
      });
      const data: RankingsResponse = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Gagal memuat peringkat agen.");
      }

      setLeaderboards(data.leaderboards);
      setAgentProfile(data.agentProfile);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Gagal memuat peringkat agen."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRankings();
  }, [loadRankings]);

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
              Dashboard Peringkat Agen
            </h1>
            <p className="mt-2 text-sm text-blue-100">
              Halo, {viewerName}. Lihat peringkat seluruh agen dalam empat
              kategori terpisah.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadRankings()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-white/30 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60 lg:self-auto"
          >
            <RefreshCw
              className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            {loading ? "Memuat..." : "Muat ulang"}
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
          >
            {error}
          </div>
        )}

        {!loading && !error && !agentProfile && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Akun Anda belum terhubung dengan profil agen. Hubungi Admin agar
            peringkat pribadi dapat ditandai.
          </div>
        )}

        <section
          aria-label="Ringkasan peringkat pribadi"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          {(Object.keys(CATEGORY_META) as RankingCategory[]).map((category) => {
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
          })}
        </section>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">
              Peringkat seluruh agen
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Akumulasi catatan per kategori. Dashboard ini bersifat baca-saja.
            </p>
          </div>
          {agentProfile && (
            <p className="text-sm font-semibold text-slate-600">
              Profil Anda: {agentProfile.fullName} · {agentProfile.agentCode}
            </p>
          )}
        </div>

        <section className="grid gap-6 xl:grid-cols-2">
          {(Object.keys(CATEGORY_META) as RankingCategory[]).map((category) => {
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
                    Belum ada data peringkat untuk kategori ini.
                  </p>
                ) : (
                  <ol className="divide-y divide-slate-100">
                    {entries.map((entry: RankingLeaderboardEntry, index) => {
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
                    })}
                  </ol>
                )}
              </article>
            );
          })}
        </section>
      </div>
    </main>
  );
}

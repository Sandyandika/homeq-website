import type { RankingCategory } from "@prisma/client";

export const RANKING_CATEGORIES: RankingCategory[] = [
  "BEST_LISTING",
  "BEST_UNIT",
  "BEST_ACHIEVEMENT",
  "BEST_SELLING",
];

export interface RankingAgentSummary {
  id: number;
  agentCode: string;
  fullName: string;
  teamName: string;
  photoUrl: string | null;
}

export interface RankingRecordSummary {
  agentId: number;
  category: RankingCategory;
  metricValue: number;
  agent: RankingAgentSummary;
}

export interface RankingLeaderboardEntry extends RankingAgentSummary {
  agentId: number;
  totalValue: number;
  entriesCount: number;
}

export type RankingLeaderboards = Record<
  RankingCategory,
  RankingLeaderboardEntry[]
>;

export interface RankingChartBucket {
  key: string;
  label: string;
  BEST_LISTING: number;
  BEST_UNIT: number;
  BEST_ACHIEVEMENT: number;
  BEST_SELLING: number;
}

export function getRankingCategorySeries(
  buckets: RankingChartBucket[],
  category: RankingCategory
): { key: string; label: string; value: number }[] {
  return buckets.map((bucket) => ({
    key: bucket.key,
    label: bucket.label,
    value: bucket[category],
  }));
}

export function buildRankingLeaderboards(
  records: RankingRecordSummary[]
): RankingLeaderboards {
  const leaderboards: RankingLeaderboards = {
    BEST_LISTING: [],
    BEST_UNIT: [],
    BEST_ACHIEVEMENT: [],
    BEST_SELLING: [],
  };

  for (const category of RANKING_CATEGORIES) {
    const agents = new Map<number, RankingLeaderboardEntry>();

    for (const record of records) {
      if (record.category !== category) continue;

      const current = agents.get(record.agentId) || {
        ...record.agent,
        agentId: record.agentId,
        totalValue: 0,
        entriesCount: 0,
      };
      current.totalValue += record.metricValue;
      current.entriesCount += 1;
      agents.set(record.agentId, current);
    }

    leaderboards[category] = Array.from(agents.values()).sort(
      (a, b) => b.totalValue - a.totalValue
    );
  }

  return leaderboards;
}

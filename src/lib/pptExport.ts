'use client';

export interface RankingLeaderboardEntry {
  agentCode: string;
  fullName: string;
  teamName: string;
  totalValue: number;
  entriesCount: number;
}

export interface RankingComparisonItem {
  category: string;
  current: number;
  previous: number;
  deltaPercent: number;
}

export interface RankingChartBucket {
  key: string;
  label: string;
  BEST_LISTING: number;
  BEST_UNIT: number;
  BEST_ACHIEVEMENT: number;
  BEST_SELLING: number;
}

async function downloadPptFromApi(payload: Record<string, unknown>, fallbackName: string) {
  const res = await fetch('/api/admin/export-ppt', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error('Gagal mengunduh file PPT.');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fallbackName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function exportAgentRankingPpt(params: {
  periodLabel: string;
  leaderboards: Record<string, RankingLeaderboardEntry[]>;
  comparison: RankingComparisonItem[];
  chartSeries: RankingChartBucket[];
}): Promise<void> {
  await downloadPptFromApi(
    { type: 'ranking', ...params },
    `HomeQ_Agent_Ranking_${new Date().toISOString().slice(0, 10)}.pptx`,
  );
}

export async function exportWebsiteInsightPpt(params: {
  periodLabel: string;
  kpis: { label: string; value: string }[];
  dailyTrend: { date: string; views: number; waClicks: number; kpr: number }[];
  topProperties: {
    listingId: number;
    name: string;
    projectName: string;
    views: number;
    waClicks: number;
  }[];
  topBanks: { bankName: string; programName: string; simulations: number }[];
}): Promise<void> {
  await downloadPptFromApi(
    { type: 'insight', ...params },
    `HomeQ_Website_Insight_${new Date().toISOString().slice(0, 10)}.pptx`,
  );
}

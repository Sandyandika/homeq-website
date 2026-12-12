import { NextRequest, NextResponse } from 'next/server';
import { RankingCategory } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';
import { recordAuditLog } from '@/lib/audit';

const CATEGORIES: RankingCategory[] = [
  'BEST_LISTING',
  'BEST_UNIT',
  'BEST_ACHIEVEMENT',
  'BEST_SELLING',
];

function getClientIp(req: NextRequest): string | null {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null;
}

type PeriodMode = 'day' | 'month' | 'year';

function buildBuckets(mode: PeriodMode): { key: string; label: string }[] {
  const now = new Date();
  const buckets: { key: string; label: string }[] = [];

  if (mode === 'day') {
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
      buckets.push({ key, label });
    }
  } else if (mode === 'month') {
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('id-ID', { month: 'short', year: '2-digit' });
      buckets.push({ key, label });
    }
  } else {
    for (let i = 4; i >= 0; i--) {
      const year = now.getFullYear() - i;
      buckets.push({ key: String(year), label: String(year) });
    }
  }

  return buckets;
}

function getBucketKey(date: Date, mode: PeriodMode): string {
  const iso = date.toISOString().slice(0, 10);
  if (mode === 'day') return iso;
  if (mode === 'month') return iso.slice(0, 7);
  return iso.slice(0, 4);
}

export async function GET(req: NextRequest) {
  const guard = await requireRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(req.url);
  const periodParam = searchParams.get('period');
  const period: PeriodMode =
    periodParam === 'day' || periodParam === 'year' ? periodParam : 'month';

  try {
    const [records, agents] = await Promise.all([
      prisma.agentRanking.findMany({
        orderBy: [{ recordedDate: 'desc' }, { id: 'desc' }],
        include: {
          agent: {
            select: {
              id: true,
              agentCode: true,
              fullName: true,
              teamName: true,
              photoUrl: true,
            },
          },
        },
      }),
      prisma.agentProfile.findMany({
        orderBy: { fullName: 'asc' },
        select: { id: true, agentCode: true, fullName: true, teamName: true },
      }),
    ]);

    const serialized = records.map((r) => ({
      ...r,
      metricValue: Number(r.metricValue),
      recordedDate: r.recordedDate.toISOString().slice(0, 10),
    }));

    // Leaderboard strictly separated per 4 categories
    const leaderboards: Record<
      RankingCategory,
      {
        agentId: number;
        agentCode: string;
        fullName: string;
        teamName: string;
        photoUrl: string | null;
        totalValue: number;
        entriesCount: number;
      }[]
    > = {
      BEST_LISTING: [],
      BEST_UNIT: [],
      BEST_ACHIEVEMENT: [],
      BEST_SELLING: [],
    };

    for (const cat of CATEGORIES) {
      const map = new Map<
        number,
        {
          agentId: number;
          agentCode: string;
          fullName: string;
          teamName: string;
          photoUrl: string | null;
          totalValue: number;
          entriesCount: number;
        }
      >();
      for (const r of serialized) {
        if (r.category !== cat) continue;
        const curr = map.get(r.agentId) || {
          agentId: r.agentId,
          agentCode: r.agent.agentCode,
          fullName: r.agent.fullName,
          teamName: r.agent.teamName,
          photoUrl: r.agent.photoUrl,
          totalValue: 0,
          entriesCount: 0,
        };
        curr.totalValue += r.metricValue;
        curr.entriesCount += 1;
        map.set(r.agentId, curr);
      }
      leaderboards[cat] = Array.from(map.values()).sort((a, b) => b.totalValue - a.totalValue);
    }

    // Historical chart buckets & period-over-period comparison
    const buckets = buildBuckets(period);
    const chartSeries = buckets.map((b) => {
      const row: {
        key: string;
        label: string;
        BEST_LISTING: number;
        BEST_UNIT: number;
        BEST_ACHIEVEMENT: number;
        BEST_SELLING: number;
      } = {
        key: b.key,
        label: b.label,
        BEST_LISTING: 0,
        BEST_UNIT: 0,
        BEST_ACHIEVEMENT: 0,
        BEST_SELLING: 0,
      };
      for (const r of records) {
        if (getBucketKey(r.recordedDate, period) === b.key) {
          row[r.category] += Number(r.metricValue);
        }
      }
      return row;
    });

    const latestBucket = chartSeries[chartSeries.length - 1];
    const prevBucket = chartSeries[chartSeries.length - 2];

    const comparison = CATEGORIES.map((cat) => {
      const current = latestBucket ? latestBucket[cat] : 0;
      const previous = prevBucket ? prevBucket[cat] : 0;
      const deltaPercent =
        previous > 0 ? Math.round(((current - previous) / previous) * 100) : current > 0 ? 100 : 0;
      return {
        category: cat,
        current,
        previous,
        deltaPercent,
      };
    });

    return NextResponse.json({
      records: serialized,
      agents,
      leaderboards,
      period,
      chartSeries,
      comparison,
    });
  } catch (error) {
    console.error('[admin/rankings GET]', error);
    return NextResponse.json({ error: 'Gagal memuat data peringkat agen.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const guard = await requireRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  try {
    const body = await req.json();
    const agentId = Number(body.agentId);
    const category = String(body.category || '') as RankingCategory;
    const metricValue = Number(body.metricValue);
    const periodLabel = String(body.periodLabel || '').trim();
    const recordedDate = new Date(String(body.recordedDate || ''));

    if (
      !Number.isInteger(agentId) ||
      agentId <= 0 ||
      !CATEGORIES.includes(category) ||
      !Number.isFinite(metricValue) ||
      metricValue < 0 ||
      !periodLabel ||
      Number.isNaN(recordedDate.getTime())
    ) {
      return NextResponse.json(
        {
          error:
            'Agen, kategori (4 kategori resmi), nilai metrik (>=0), label periode, dan tanggal tercatat wajib valid.',
        },
        { status: 400 },
      );
    }

    const created = await prisma.agentRanking.create({
      data: {
        agentId,
        category,
        metricValue,
        periodLabel,
        recordedDate,
        createdById: guard.user.id,
      },
      include: {
        agent: { select: { id: true, agentCode: true, fullName: true, teamName: true } },
      },
    });

    await recordAuditLog({
      actorUserId: guard.user.id,
      actorRole: guard.user.role,
      action: 'AGENT_RANKING_CREATE',
      entityType: 'AgentRanking',
      entityId: created.id,
      newValues: {
        agentId,
        category,
        metricValue: Number(created.metricValue),
        recordedDate: created.recordedDate.toISOString().slice(0, 10),
      },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json(
      {
        record: {
          ...created,
          metricValue: Number(created.metricValue),
          recordedDate: created.recordedDate.toISOString().slice(0, 10),
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error('[admin/rankings POST]', error);
    return NextResponse.json({ error: 'Gagal menambahkan nilai peringkat.' }, { status: 500 });
  }
}

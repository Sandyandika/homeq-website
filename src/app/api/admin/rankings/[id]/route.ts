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

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await requireRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const rankingId = Number(id);
  if (!Number.isInteger(rankingId) || rankingId <= 0) {
    return NextResponse.json({ error: 'ID ranking tidak valid.' }, { status: 400 });
  }

  try {
    const existing = await prisma.agentRanking.findUnique({ where: { id: rankingId } });
    if (!existing) {
      return NextResponse.json({ error: 'Data ranking tidak ditemukan.' }, { status: 404 });
    }

    const body = await req.json();
    const category =
      body.category && CATEGORIES.includes(body.category)
        ? (body.category as RankingCategory)
        : existing.category;
    const metricValue =
      body.metricValue !== undefined ? Number(body.metricValue) : Number(existing.metricValue);
    const periodLabel =
      body.periodLabel !== undefined ? String(body.periodLabel).trim() : existing.periodLabel;
    const recordedDate =
      body.recordedDate !== undefined ? new Date(String(body.recordedDate)) : existing.recordedDate;

    if (!Number.isFinite(metricValue) || metricValue < 0 || Number.isNaN(recordedDate.getTime())) {
      return NextResponse.json({ error: 'Nilai metrik atau tanggal tidak valid.' }, { status: 400 });
    }

    const updated = await prisma.agentRanking.update({
      where: { id: rankingId },
      data: {
        category,
        metricValue,
        periodLabel,
        recordedDate,
      },
      include: {
        agent: { select: { id: true, agentCode: true, fullName: true, teamName: true } },
      },
    });

    await recordAuditLog({
      actorUserId: guard.user.id,
      actorRole: guard.user.role,
      action: 'AGENT_RANKING_UPDATE',
      entityType: 'AgentRanking',
      entityId: updated.id,
      oldValues: {
        category: existing.category,
        metricValue: Number(existing.metricValue),
        recordedDate: existing.recordedDate.toISOString().slice(0, 10),
      },
      newValues: {
        category: updated.category,
        metricValue: Number(updated.metricValue),
        recordedDate: updated.recordedDate.toISOString().slice(0, 10),
      },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({
      record: {
        ...updated,
        metricValue: Number(updated.metricValue),
        recordedDate: updated.recordedDate.toISOString().slice(0, 10),
      },
    });
  } catch (error) {
    console.error('[admin/rankings PATCH]', error);
    return NextResponse.json({ error: 'Gagal memperbarui data ranking.' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await requireRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const rankingId = Number(id);
  if (!Number.isInteger(rankingId) || rankingId <= 0) {
    return NextResponse.json({ error: 'ID ranking tidak valid.' }, { status: 400 });
  }

  try {
    const deleted = await prisma.agentRanking.delete({ where: { id: rankingId } });
    await recordAuditLog({
      actorUserId: guard.user.id,
      actorRole: guard.user.role,
      action: 'AGENT_RANKING_DELETE',
      entityType: 'AgentRanking',
      entityId: deleted.id,
      oldValues: {
        agentId: deleted.agentId,
        category: deleted.category,
        metricValue: Number(deleted.metricValue),
      },
      ipAddress: getClientIp(req),
    });
    return NextResponse.json({ deleted: true, id: rankingId });
  } catch (error) {
    console.error('[admin/rankings DELETE]', error);
    return NextResponse.json({ error: 'Gagal menghapus data ranking.' }, { status: 500 });
  }
}

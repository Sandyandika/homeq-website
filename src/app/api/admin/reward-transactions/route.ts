import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';
import { recordAuditLog } from '@/lib/audit';

function getClientIp(req: NextRequest): string | null {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null;
}

export async function GET() {
  const guard = await requireRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  try {
    const [members, transactions, statusGroups] = await Promise.all([
      prisma.memberProfile.findMany({
        where: { user: { isActive: true } },
        orderBy: { user: { name: 'asc' } },
        select: {
          id: true,
          user: { select: { name: true, email: true } },
        },
      }),
      prisma.rewardTransaction.findMany({
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: 100,
        include: {
          member: {
            select: { user: { select: { name: true, email: true } } },
          },
        },
      }),
      prisma.rewardTransaction.groupBy({
        by: ['status'],
        _count: { _all: true },
        _sum: { amount: true },
      }),
    ]);

    const summary = {
      PENDING: 0,
      VALID: 0,
      REJECTED: 0,
      validAmount: 0,
    };
    for (const group of statusGroups) {
      if (group.status === 'PENDING') summary.PENDING = group._count._all;
      if (group.status === 'VALID') {
        summary.VALID = group._count._all;
        summary.validAmount = Number(group._sum.amount ?? 0);
      }
      if (group.status === 'REJECTED') summary.REJECTED = group._count._all;
    }

    return NextResponse.json({ members, transactions, summary });
  } catch (error) {
    console.error('[admin/reward-transactions GET]', error);
    return NextResponse.json(
      { error: 'Gagal memuat transaksi HOMEQ REWARDS.' },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  const guard = await requireRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  try {
    const body = await req.json();
    const memberProfileId = Number(body.memberProfileId);
    const amount = Number(body.amount);
    const description = String(body.description || '').trim();

    if (
      !Number.isInteger(memberProfileId) ||
      memberProfileId <= 0 ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      description.length > 500
    ) {
      return NextResponse.json(
        { error: 'Member, jumlah transaksi positif, dan keterangan maksimal 500 karakter wajib valid.' },
        { status: 400 },
      );
    }

    const member = await prisma.memberProfile.findFirst({
      where: { id: memberProfileId, user: { isActive: true } },
      select: { id: true },
    });
    if (!member) {
      return NextResponse.json({ error: 'Member tidak ditemukan atau tidak aktif.' }, { status: 404 });
    }

    const transaction = await prisma.rewardTransaction.create({
      data: {
        memberProfileId,
        amount,
        description: description || null,
      },
      include: {
        member: { select: { user: { select: { name: true, email: true } } } },
      },
    });

    await recordAuditLog({
      actorUserId: guard.user.id,
      actorRole: guard.user.role,
      action: 'REWARD_TRANSACTION_CREATE',
      entityType: 'RewardTransaction',
      entityId: transaction.id,
      newValues: {
        memberProfileId,
        amount: Number(transaction.amount),
        status: transaction.status,
      },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ transaction }, { status: 201 });
  } catch (error) {
    console.error('[admin/reward-transactions POST]', error);
    return NextResponse.json(
      { error: 'Gagal mencatat transaksi HOMEQ REWARDS.' },
      { status: 500 },
    );
  }
}

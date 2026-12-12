import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';
import { recordAuditLog } from '@/lib/audit';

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
  const transactionId = Number(id);
  if (!Number.isInteger(transactionId) || transactionId <= 0) {
    return NextResponse.json({ error: 'ID transaksi tidak valid.' }, { status: 400 });
  }

  try {
    const body = await req.json();
    const status = body.status;
    if (status !== 'VALID' && status !== 'REJECTED') {
      return NextResponse.json({ error: 'Status transaksi hanya dapat diubah menjadi VALID atau REJECTED.' }, { status: 400 });
    }

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.rewardTransaction.findUnique({
        where: { id: transactionId },
      });
      if (!existing) return { error: 'NOT_FOUND' as const };

      const changed = await tx.rewardTransaction.updateMany({
        where: { id: transactionId, status: 'PENDING' },
        data: {
          status,
          validatedAt: status === 'VALID' ? new Date() : null,
          validatedById: guard.user.id,
        },
      });
      if (changed.count !== 1) return { error: 'ALREADY_REVIEWED' as const };

      if (status === 'VALID') {
        const member = await tx.memberProfile.update({
          where: { id: existing.memberProfileId },
          data: {
            validTransactionsCount: { increment: 1 },
            lotteryTickets: { increment: 1 },
          },
          select: { id: true, referredByCode: true },
        });

        if (member.referredByCode) {
          const firstValidReferral = await tx.memberProfile.updateMany({
            where: {
              id: member.id,
              referralCountedAt: null,
            },
            data: { referralCountedAt: new Date() },
          });
          if (firstValidReferral.count === 1) {
            await tx.memberProfile.updateMany({
              where: { referralCode: member.referredByCode },
              data: { validReferralsCount: { increment: 1 } },
            });
          }
        }
      }

      return {
        transaction: await tx.rewardTransaction.findUnique({
          where: { id: transactionId },
          include: {
            member: { select: { user: { select: { name: true, email: true } } } },
          },
        }),
        oldStatus: existing.status,
      };
    });

    if ('error' in result) {
      return NextResponse.json(
        { error: result.error === 'NOT_FOUND' ? 'Transaksi tidak ditemukan.' : 'Transaksi ini sudah ditinjau.' },
        { status: result.error === 'NOT_FOUND' ? 404 : 409 },
      );
    }
    if (!result.transaction) {
      return NextResponse.json({ error: 'Transaksi tidak ditemukan setelah diperbarui.' }, { status: 500 });
    }

    await recordAuditLog({
      actorUserId: guard.user.id,
      actorRole: guard.user.role,
      action: `REWARD_TRANSACTION_${status}`,
      entityType: 'RewardTransaction',
      entityId: transactionId,
      oldValues: { status: result.oldStatus },
      newValues: { status: result.transaction.status },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ transaction: result.transaction });
  } catch (error) {
    console.error('[admin/reward-transactions PATCH]', error);
    return NextResponse.json(
      { error: 'Gagal memvalidasi transaksi HOMEQ REWARDS.' },
      { status: 500 },
    );
  }
}

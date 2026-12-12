import { NextRequest, NextResponse } from 'next/server';
import { BankProjectScope } from '@prisma/client';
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
  const bankId = Number(id);
  if (!Number.isInteger(bankId) || bankId <= 0) {
    return NextResponse.json({ error: 'ID program bank tidak valid.' }, { status: 400 });
  }

  try {
    const existing = await prisma.bankKprProgram.findUnique({ where: { id: bankId } });
    if (!existing) {
      return NextResponse.json({ error: 'Program bank tidak ditemukan.' }, { status: 404 });
    }

    const body = await req.json();
    const projectScope: BankProjectScope =
      body.projectScope === 'SPECIAL'
        ? 'SPECIAL'
        : body.projectScope === 'GENERAL'
          ? 'GENERAL'
          : existing.projectScope;

    const updated = await prisma.bankKprProgram.update({
      where: { id: bankId },
      data: {
        bankName:
          body.bankName !== undefined ? String(body.bankName).trim() : existing.bankName,
        programName:
          body.programName !== undefined
            ? String(body.programName).trim()
            : existing.programName,
        projectScope,
        fixedRatePercent:
          body.fixedRatePercent !== undefined
            ? Number(body.fixedRatePercent)
            : existing.fixedRatePercent,
        fixedYears:
          body.fixedYears !== undefined ? Number(body.fixedYears) : existing.fixedYears,
        floatingRatePercent:
          body.floatingRatePercent !== undefined
            ? Number(body.floatingRatePercent)
            : existing.floatingRatePercent,
        minTenorYears:
          body.minTenorYears !== undefined
            ? Number(body.minTenorYears)
            : existing.minTenorYears,
        maxTenorYears:
          body.maxTenorYears !== undefined
            ? Number(body.maxTenorYears)
            : existing.maxTenorYears,
        isActive: body.isActive !== undefined ? Boolean(body.isActive) : existing.isActive,
      },
    });

    await recordAuditLog({
      actorUserId: guard.user.id,
      actorRole: guard.user.role,
      action: 'BANK_KPR_UPDATE',
      entityType: 'BankKprProgram',
      entityId: updated.id,
      oldValues: {
        fixedRatePercent: Number(existing.fixedRatePercent),
        floatingRatePercent: Number(existing.floatingRatePercent),
        isActive: existing.isActive,
      },
      newValues: {
        fixedRatePercent: Number(updated.fixedRatePercent),
        floatingRatePercent: Number(updated.floatingRatePercent),
        isActive: updated.isActive,
      },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({
      bank: {
        ...updated,
        fixedRatePercent: Number(updated.fixedRatePercent),
        floatingRatePercent: Number(updated.floatingRatePercent),
      },
    });
  } catch (error) {
    console.error('[admin/banks PATCH]', error);
    return NextResponse.json({ error: 'Gagal memperbarui program KPR.' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await requireRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const bankId = Number(id);
  if (!Number.isInteger(bankId) || bankId <= 0) {
    return NextResponse.json({ error: 'ID program bank tidak valid.' }, { status: 400 });
  }

  try {
    const simCount = await prisma.kprSimulationLog.count({
      where: { bankProgramId: bankId },
    });

    if (simCount > 0) {
      const deactivated = await prisma.bankKprProgram.update({
        where: { id: bankId },
        data: { isActive: false },
      });
      return NextResponse.json({
        deactivated: true,
        bank: {
          ...deactivated,
          fixedRatePercent: Number(deactivated.fixedRatePercent),
          floatingRatePercent: Number(deactivated.floatingRatePercent),
        },
        message: 'Program memiliki riwayat simulasi sehingga dinonaktifkan.',
      });
    }

    const deleted = await prisma.bankKprProgram.delete({ where: { id: bankId } });
    await recordAuditLog({
      actorUserId: guard.user.id,
      actorRole: guard.user.role,
      action: 'BANK_KPR_DELETE',
      entityType: 'BankKprProgram',
      entityId: deleted.id,
      oldValues: { bankName: deleted.bankName, programName: deleted.programName },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ deleted: true, id: bankId });
  } catch (error) {
    console.error('[admin/banks DELETE]', error);
    return NextResponse.json({ error: 'Gagal menghapus program KPR.' }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { BankProjectScope } from '@prisma/client';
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
    const banks = await prisma.bankKprProgram.findMany({
      orderBy: [{ isActive: 'desc' }, { bankName: 'asc' }, { id: 'asc' }],
    });

    return NextResponse.json({
      banks: banks.map((b) => ({
        ...b,
        fixedRatePercent: Number(b.fixedRatePercent),
        floatingRatePercent: Number(b.floatingRatePercent),
      })),
    });
  } catch (error) {
    console.error('[admin/banks GET]', error);
    return NextResponse.json({ error: 'Gagal memuat program KPR bank.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const guard = await requireRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  try {
    const body = await req.json();
    const bankName = String(body.bankName || '').trim();
    const programName = String(body.programName || '').trim();
    const projectScope: BankProjectScope =
      body.projectScope === 'SPECIAL' ? 'SPECIAL' : 'GENERAL';
    const fixedRatePercent = Number(body.fixedRatePercent);
    const fixedYears = Number(body.fixedYears);
    const floatingRatePercent = Number(body.floatingRatePercent);
    const minTenorYears = Number(body.minTenorYears ?? 5);
    const maxTenorYears = Number(body.maxTenorYears ?? 25);

    if (
      !bankName ||
      !programName ||
      !Number.isFinite(fixedRatePercent) ||
      fixedRatePercent < 0 ||
      !Number.isInteger(fixedYears) ||
      fixedYears < 1 ||
      !Number.isFinite(floatingRatePercent) ||
      floatingRatePercent < 0 ||
      !Number.isInteger(minTenorYears) ||
      !Number.isInteger(maxTenorYears) ||
      minTenorYears < 1 ||
      maxTenorYears < minTenorYears
    ) {
      return NextResponse.json(
        { error: 'Data program suku bunga bank tidak valid.' },
        { status: 400 },
      );
    }

    const created = await prisma.bankKprProgram.create({
      data: {
        bankName,
        programName,
        projectScope,
        fixedRatePercent,
        fixedYears,
        floatingRatePercent,
        minTenorYears,
        maxTenorYears,
        isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
      },
    });

    await recordAuditLog({
      actorUserId: guard.user.id,
      actorRole: guard.user.role,
      action: 'BANK_KPR_CREATE',
      entityType: 'BankKprProgram',
      entityId: created.id,
      newValues: {
        bankName: created.bankName,
        programName: created.programName,
        fixedRatePercent: Number(created.fixedRatePercent),
      },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json(
      {
        bank: {
          ...created,
          fixedRatePercent: Number(created.fixedRatePercent),
          floatingRatePercent: Number(created.floatingRatePercent),
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error('[admin/banks POST]', error);
    return NextResponse.json({ error: 'Gagal menambahkan program KPR.' }, { status: 500 });
  }
}

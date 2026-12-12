import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';
import { recordAuditLog } from '@/lib/audit';
import { hashPassword } from '@/lib/password';
import { isValidWhatsappNumber, normalizeWhatsappNumber } from '@/lib/normalize';

function getClientIp(req: NextRequest): string | null {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null;
}

export async function GET() {
  const guard = await requireRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  try {
    const agents = await prisma.agentProfile.findMany({
      orderBy: [{ fullName: 'asc' }, { id: 'asc' }],
      include: {
        user: { select: { id: true, email: true, isActive: true } },
        _count: { select: { listings: true, rankings: true } },
      },
    });
    return NextResponse.json({ agents });
  } catch (error) {
    console.error('[admin/agents GET]', error);
    return NextResponse.json({ error: 'Gagal memuat data agen.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const guard = await requireRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  try {
    const body = await req.json();
    const agentCode = String(body.agentCode || '').trim().toUpperCase();
    const fullName = String(body.fullName || '').trim();
    const teamName = String(body.teamName || '').trim();
    const rawWa = String(body.whatsappNumber || '').trim();
    const photoUrl = body.photoUrl ? String(body.photoUrl).trim() : null;
    const createAccount = Boolean(body.createAccount);
    const email = body.email ? String(body.email).trim().toLowerCase() : '';
    const password = body.password ? String(body.password) : '';

    if (!agentCode || !fullName || !teamName || !isValidWhatsappNumber(rawWa)) {
      return NextResponse.json(
        { error: 'Kode agen, nama lengkap, nama tim, dan nomor WA valid wajib diisi.' },
        { status: 400 },
      );
    }

    if (createAccount && (!email || password.length < 6)) {
      return NextResponse.json(
        { error: 'Email dan password (min. 6 karakter) wajib diisi untuk membuat akun Agent.' },
        { status: 400 },
      );
    }

    const whatsappNumber = normalizeWhatsappNumber(rawWa);

    const created = await prisma.$transaction(async (tx) => {
      let userId: number | null = null;
      if (createAccount) {
        const user = await tx.user.create({
          data: {
            email,
            name: fullName,
            passwordHash: hashPassword(password),
            role: 'AGENT',
            isActive: true,
          },
        });
        userId = user.id;
      }

      return tx.agentProfile.create({
        data: {
          userId,
          agentCode,
          fullName,
          teamName,
          whatsappNumber,
          photoUrl,
        },
        include: {
          user: { select: { id: true, email: true, isActive: true } },
          _count: { select: { listings: true, rankings: true } },
        },
      });
    });

    await recordAuditLog({
      actorUserId: guard.user.id,
      actorRole: guard.user.role,
      action: 'AGENT_CREATE',
      entityType: 'AgentProfile',
      entityId: created.id,
      newValues: {
        agentCode: created.agentCode,
        fullName: created.fullName,
        whatsappNumber: created.whatsappNumber,
      },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ agent: created }, { status: 201 });
  } catch (error) {
    console.error('[admin/agents POST]', error);
    return NextResponse.json(
      { error: 'Gagal membuat agen (pastikan kode agen / email belum digunakan).' },
      { status: 400 },
    );
  }
}

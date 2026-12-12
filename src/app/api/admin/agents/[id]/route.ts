import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';
import { recordAuditLog } from '@/lib/audit';
import { isValidWhatsappNumber, normalizeWhatsappNumber } from '@/lib/normalize';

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
  const agentId = Number(id);
  if (!Number.isInteger(agentId) || agentId <= 0) {
    return NextResponse.json({ error: 'ID agen tidak valid.' }, { status: 400 });
  }

  try {
    const existing = await prisma.agentProfile.findUnique({ where: { id: agentId } });
    if (!existing) {
      return NextResponse.json({ error: 'Agen tidak ditemukan.' }, { status: 404 });
    }

    const body = await req.json();
    let nextWa = existing.whatsappNumber;
    if (body.whatsappNumber !== undefined) {
      if (!isValidWhatsappNumber(String(body.whatsappNumber))) {
        return NextResponse.json({ error: 'Nomor WhatsApp tidak valid.' }, { status: 400 });
      }
      nextWa = normalizeWhatsappNumber(String(body.whatsappNumber));
    }

    const updated = await prisma.agentProfile.update({
      where: { id: agentId },
      data: {
        fullName:
          body.fullName !== undefined ? String(body.fullName).trim() : existing.fullName,
        teamName:
          body.teamName !== undefined ? String(body.teamName).trim() : existing.teamName,
        whatsappNumber: nextWa,
        photoUrl:
          body.photoUrl !== undefined
            ? body.photoUrl
              ? String(body.photoUrl).trim()
              : null
            : existing.photoUrl,
      },
      include: {
        user: { select: { id: true, email: true, isActive: true } },
        _count: { select: { listings: true, rankings: true } },
      },
    });

    const waChanged = existing.whatsappNumber !== updated.whatsappNumber;
    await recordAuditLog({
      actorUserId: guard.user.id,
      actorRole: guard.user.role,
      action: waChanged ? 'AGENT_WA_UPDATE' : 'AGENT_UPDATE',
      entityType: 'AgentProfile',
      entityId: updated.id,
      oldValues: {
        fullName: existing.fullName,
        teamName: existing.teamName,
        whatsappNumber: existing.whatsappNumber,
      },
      newValues: {
        fullName: updated.fullName,
        teamName: updated.teamName,
        whatsappNumber: updated.whatsappNumber,
      },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ agent: updated });
  } catch (error) {
    console.error('[admin/agents PATCH]', error);
    return NextResponse.json({ error: 'Gagal memperbarui profil agen.' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await requireRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const agentId = Number(id);
  if (!Number.isInteger(agentId) || agentId <= 0) {
    return NextResponse.json({ error: 'ID agen tidak valid.' }, { status: 400 });
  }

  try {
    const listingCount = await prisma.listing.count({ where: { agentId } });
    if (listingCount > 0) {
      return NextResponse.json(
        { error: 'Agen masih terhubung ke listing aktif. Pindahkan listing terlebih dahulu.' },
        { status: 400 },
      );
    }

    const deleted = await prisma.agentProfile.delete({ where: { id: agentId } });
    await recordAuditLog({
      actorUserId: guard.user.id,
      actorRole: guard.user.role,
      action: 'AGENT_DELETE',
      entityType: 'AgentProfile',
      entityId: deleted.id,
      oldValues: {
        agentCode: deleted.agentCode,
        fullName: deleted.fullName,
      },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ deleted: true, id: agentId });
  } catch (error) {
    console.error('[admin/agents DELETE]', error);
    return NextResponse.json({ error: 'Gagal menghapus agen.' }, { status: 500 });
  }
}

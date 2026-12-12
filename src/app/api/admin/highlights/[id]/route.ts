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
  const highlightId = Number(id);
  if (!Number.isInteger(highlightId) || highlightId <= 0) {
    return NextResponse.json({ error: 'ID highlight tidak valid.' }, { status: 400 });
  }

  try {
    const existing = await prisma.listingHighlight.findUnique({
      where: { id: highlightId },
    });
    if (!existing) {
      return NextResponse.json({ error: 'Highlight tidak ditemukan.' }, { status: 404 });
    }

    const body = await req.json();
    const startDate =
      body.startDate !== undefined ? new Date(String(body.startDate)) : existing.startDate;
    const endDate =
      body.endDate !== undefined ? new Date(String(body.endDate)) : existing.endDate;

    if (
      Number.isNaN(startDate.getTime()) ||
      Number.isNaN(endDate.getTime()) ||
      endDate < startDate
    ) {
      return NextResponse.json({ error: 'Rentang tanggal tidak valid.' }, { status: 400 });
    }

    const updated = await prisma.listingHighlight.update({
      where: { id: highlightId },
      data: {
        startDate,
        endDate,
        sortOrder:
          body.sortOrder !== undefined ? Number(body.sortOrder) : existing.sortOrder,
        isActive: body.isActive !== undefined ? Boolean(body.isActive) : existing.isActive,
      },
      include: {
        listing: {
          include: {
            project: true,
            cluster: true,
            photos: { orderBy: { sortOrder: 'asc' }, take: 1 },
          },
        },
      },
    });

    await recordAuditLog({
      actorUserId: guard.user.id,
      actorRole: guard.user.role,
      action: 'HIGHLIGHT_UPDATE',
      entityType: 'ListingHighlight',
      entityId: updated.id,
      oldValues: {
        isActive: existing.isActive,
        sortOrder: existing.sortOrder,
      },
      newValues: {
        isActive: updated.isActive,
        sortOrder: updated.sortOrder,
      },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({
      highlight: {
        ...updated,
        startDate: updated.startDate.toISOString().slice(0, 10),
        endDate: updated.endDate.toISOString().slice(0, 10),
        listing: {
          ...updated.listing,
          basePrice: Number(updated.listing.basePrice),
        },
      },
    });
  } catch (error) {
    console.error('[admin/highlights PATCH]', error);
    return NextResponse.json({ error: 'Gagal memperbarui highlight.' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await requireRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const highlightId = Number(id);
  if (!Number.isInteger(highlightId) || highlightId <= 0) {
    return NextResponse.json({ error: 'ID highlight tidak valid.' }, { status: 400 });
  }

  try {
    const deleted = await prisma.listingHighlight.delete({ where: { id: highlightId } });
    await recordAuditLog({
      actorUserId: guard.user.id,
      actorRole: guard.user.role,
      action: 'HIGHLIGHT_DELETE',
      entityType: 'ListingHighlight',
      entityId: deleted.id,
      oldValues: { listingId: deleted.listingId },
      ipAddress: getClientIp(req),
    });
    return NextResponse.json({ deleted: true, id: highlightId });
  } catch (error) {
    console.error('[admin/highlights DELETE]', error);
    return NextResponse.json({ error: 'Gagal menghapus highlight.' }, { status: 500 });
  }
}

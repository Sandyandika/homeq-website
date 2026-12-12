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
    const [highlights, publishedListings] = await Promise.all([
      prisma.listingHighlight.findMany({
        orderBy: [{ sortOrder: 'asc' }, { id: 'desc' }],
        include: {
          listing: {
            include: {
              project: true,
              cluster: true,
              photos: { orderBy: { sortOrder: 'asc' }, take: 1 },
            },
          },
        },
      }),
      prisma.listing.findMany({
        where: { adminStatus: 'PUBLISHED', availabilityStatus: 'AVAILABLE' },
        orderBy: { titleType: 'asc' },
        select: {
          id: true,
          listingCode: true,
          titleType: true,
          basePrice: true,
          project: { select: { name: true } },
          cluster: { select: { name: true } },
        },
      }),
    ]);

    return NextResponse.json({
      highlights: highlights.map((h) => ({
        ...h,
        startDate: h.startDate.toISOString().slice(0, 10),
        endDate: h.endDate.toISOString().slice(0, 10),
        listing: {
          ...h.listing,
          basePrice: Number(h.listing.basePrice),
        },
      })),
      publishedListings: publishedListings.map((l) => ({
        ...l,
        basePrice: Number(l.basePrice),
      })),
    });
  } catch (error) {
    console.error('[admin/highlights GET]', error);
    return NextResponse.json({ error: 'Gagal memuat data highlight.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const guard = await requireRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  try {
    const body = await req.json();
    const listingId = Number(body.listingId);
    const startDate = new Date(String(body.startDate || ''));
    const endDate = new Date(String(body.endDate || ''));
    const sortOrder = Number(body.sortOrder ?? 0);

    if (
      !Number.isInteger(listingId) ||
      listingId <= 0 ||
      Number.isNaN(startDate.getTime()) ||
      Number.isNaN(endDate.getTime()) ||
      endDate < startDate
    ) {
      return NextResponse.json(
        { error: 'Listing, tanggal mulai, dan tanggal selesai wajib valid.' },
        { status: 400 },
      );
    }

    const listing = await prisma.listing.findUnique({
      where: { id: listingId },
      select: { id: true, adminStatus: true, listingCode: true, titleType: true },
    });
    if (!listing) {
      return NextResponse.json({ error: 'Listing tidak ditemukan.' }, { status: 404 });
    }
    if (listing.adminStatus !== 'PUBLISHED') {
      return NextResponse.json(
        { error: 'Hanya listing berstatus PUBLISHED yang dapat dimasukkan ke Highlight.' },
        { status: 400 },
      );
    }

    const created = await prisma.listingHighlight.create({
      data: {
        listingId,
        startDate,
        endDate,
        sortOrder: Number.isFinite(sortOrder) ? sortOrder : 0,
        isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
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
      action: 'HIGHLIGHT_CREATE',
      entityType: 'ListingHighlight',
      entityId: created.id,
      newValues: {
        listingId,
        startDate: created.startDate.toISOString().slice(0, 10),
        endDate: created.endDate.toISOString().slice(0, 10),
        sortOrder: created.sortOrder,
      },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json(
      {
        highlight: {
          ...created,
          startDate: created.startDate.toISOString().slice(0, 10),
          endDate: created.endDate.toISOString().slice(0, 10),
          listing: {
            ...created.listing,
            basePrice: Number(created.listing.basePrice),
          },
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error('[admin/highlights POST]', error);
    return NextResponse.json({ error: 'Gagal menambahkan highlight.' }, { status: 500 });
  }
}

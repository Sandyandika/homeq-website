import { NextRequest, NextResponse } from 'next/server';
import { AdminListingStatus, AvailabilityStatus, Prisma, RentPeriod, TransactionType } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';
import { recordAuditLog } from '@/lib/audit';
import { normalizeEntityName } from '@/lib/normalize';

function getClientIp(req: NextRequest): string | null {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null;
}

function toNumber(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

export async function GET(req: NextRequest) {
  const guard = await requireRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(req.url);
  const statusParam = searchParams.get('status')?.trim().toUpperCase();
  const q = searchParams.get('q')?.trim();

  const where: Prisma.ListingWhereInput = {};
  if (
    statusParam &&
    ['DRAFT', 'APPROVED', 'PUBLISHED', 'ARCHIVED'].includes(statusParam)
  ) {
    where.adminStatus = statusParam as AdminListingStatus;
  }
  if (q) {
    where.OR = [
      { listingCode: { contains: q } },
      { titleType: { contains: q } },
      { project: { name: { contains: q } } },
      { project: { location: { contains: q } } },
      { cluster: { name: { contains: q } } },
      { agent: { fullName: { contains: q } } },
    ];
  }

  try {
    const listings = await prisma.listing.findMany({
      where,
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
      include: {
        project: true,
        cluster: true,
        agent: true,
        photos: { orderBy: { sortOrder: 'asc' } },
        highlights: { orderBy: { sortOrder: 'asc' } },
      },
    });

    const formatted = listings.map((item) => ({
      ...item,
      basePrice: Number(item.basePrice),
      minDp: item.minDp !== null ? Number(item.minDp) : null,
      installmentDp: item.installmentDp !== null ? Number(item.installmentDp) : null,
      landArea: item.landArea !== null ? Number(item.landArea) : null,
      buildingArea: item.buildingArea !== null ? Number(item.buildingArea) : null,
    }));

    return NextResponse.json({ listings: formatted });
  } catch (error) {
    console.error('[admin/listings GET]', error);
    return NextResponse.json({ error: 'Gagal memuat listing admin.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const guard = await requireRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  try {
    const body = await req.json();

    const projectName = normalizeEntityName(String(body.projectName || ''));
    const projectLocation = String(body.projectLocation || '').trim();
    const developerName = body.developerName ? String(body.developerName).trim() : null;
    const clusterNameRaw = body.clusterName ? normalizeEntityName(String(body.clusterName)) : '';
    const titleType = String(body.titleType || '').trim();
    const propertyCategory = String(body.propertyCategory || 'Rumah').trim();
    const agentId = Number(body.agentId);

    if (!projectName || !projectLocation || !titleType || !Number.isInteger(agentId) || agentId <= 0) {
      return NextResponse.json(
        { error: 'Nama proyek, lokasi proyek, tipe unit, dan agen wajib diisi.' },
        { status: 400 },
      );
    }

    const agent = await prisma.agentProfile.findUnique({ where: { id: agentId } });
    if (!agent) {
      return NextResponse.json({ error: 'Agen tidak ditemukan.' }, { status: 404 });
    }

    const basePrice = toNumber(body.basePrice) ?? 0;
    if (basePrice < 0) {
      return NextResponse.json({ error: 'Harga dasar tidak boleh negatif.' }, { status: 400 });
    }

    const transactionType: TransactionType =
      body.transactionType === 'RENT' ? 'RENT' : 'SALE';
    const rentPeriod: RentPeriod | null =
      transactionType === 'RENT'
        ? body.rentPeriod === 'MONTHLY'
          ? 'MONTHLY'
          : 'YEARLY'
        : null;

    const availabilityStatus: AvailabilityStatus = ['AVAILABLE', 'SOLD', 'RENTED'].includes(
      body.availabilityStatus,
    )
      ? body.availabilityStatus
      : 'AVAILABLE';

    const photoUrls: string[] = Array.isArray(body.photoUrls)
      ? body.photoUrls
          .map((u: unknown) => String(u).trim())
          .filter((u: string) => u.length > 0)
          .slice(0, 10)
      : [];

    const paymentMethods: string[] =
      Array.isArray(body.paymentMethods) && body.paymentMethods.length > 0
        ? body.paymentMethods.map((m: unknown) => String(m))
        : ['KPR'];

    const facilities: string[] = Array.isArray(body.facilities)
      ? body.facilities.map((f: unknown) => String(f).trim()).filter(Boolean)
      : [];

    const listingCode =
      String(body.listingCode || '').trim() ||
      `HQ-${Date.now().toString(36).toUpperCase()}`;

    const created = await prisma.$transaction(async (tx) => {
      let project = await tx.project.findUnique({ where: { name: projectName } });
      if (!project) {
        project = await tx.project.create({
          data: {
            name: projectName,
            location: projectLocation,
            developerName,
          },
        });
      } else if (projectLocation && project.location !== projectLocation) {
        project = await tx.project.update({
          where: { id: project.id },
          data: {
            location: projectLocation,
            ...(developerName ? { developerName } : {}),
          },
        });
      }

      let clusterId: number | null = null;
      if (clusterNameRaw) {
        const existingCluster = await tx.cluster.findUnique({
          where: { projectId_name: { projectId: project.id, name: clusterNameRaw } },
        });
        if (existingCluster) {
          clusterId = existingCluster.id;
        } else {
          const newCluster = await tx.cluster.create({
            data: { projectId: project.id, name: clusterNameRaw },
          });
          clusterId = newCluster.id;
        }
      }

      return tx.listing.create({
        data: {
          listingCode,
          projectId: project.id,
          clusterId,
          agentId: agent.id,
          titleType,
          typeCode: body.typeCode ? String(body.typeCode).trim() : null,
          propertyCategory,
          transactionType,
          rentPeriod,
          landDimension: body.landDimension ? String(body.landDimension).trim() : null,
          landArea: toNumber(body.landArea),
          buildingArea: toNumber(body.buildingArea),
          floors: toNumber(body.floors),
          bedrooms: toNumber(body.bedrooms),
          bathrooms: toNumber(body.bathrooms),
          facilities,
          basePrice,
          minDp: toNumber(body.minDp),
          priceSource: body.priceSource ? String(body.priceSource).trim() : null,
          isPriceConfirmed: Boolean(body.isPriceConfirmed),
          availabilityStatus,
          adminStatus: 'DRAFT',
          paymentMethods,
          installmentTenor: toNumber(body.installmentTenor),
          installmentDp: toNumber(body.installmentDp),
          isPromo: Boolean(body.isPromo),
          promoDetails: body.promoDetails ? String(body.promoDetails).trim() : null,
          notes: body.notes ? String(body.notes).trim() : null,
          photos: {
            create: photoUrls.map((url, idx) => ({
              photoUrl: url,
              sortOrder: idx,
            })),
          },
        },
        include: {
          project: true,
          cluster: true,
          agent: true,
          photos: { orderBy: { sortOrder: 'asc' } },
        },
      });
    });

    await recordAuditLog({
      actorUserId: guard.user.id,
      actorRole: guard.user.role,
      action: 'LISTING_CREATE',
      entityType: 'Listing',
      entityId: created.id,
      newValues: {
        listingCode: created.listingCode,
        titleType: created.titleType,
        basePrice: Number(created.basePrice),
        adminStatus: created.adminStatus,
      },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json(
      {
        listing: {
          ...created,
          basePrice: Number(created.basePrice),
          minDp: created.minDp !== null ? Number(created.minDp) : null,
          installmentDp: created.installmentDp !== null ? Number(created.installmentDp) : null,
          landArea: created.landArea !== null ? Number(created.landArea) : null,
          buildingArea: created.buildingArea !== null ? Number(created.buildingArea) : null,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error('[admin/listings POST]', error);
    return NextResponse.json({ error: 'Gagal membuat listing baru.' }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { AdminListingStatus, AvailabilityStatus, RentPeriod, TransactionType } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';
import { recordAuditLog } from '@/lib/audit';
import { isValidWhatsappNumber, normalizeEntityName } from '@/lib/normalize';
import { canTransitionListingStatus } from '@/lib/listing-status';

function getClientIp(req: NextRequest): string | null {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null;
}

function toNumber(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await requireRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const listingId = Number(id);
  if (!Number.isInteger(listingId) || listingId <= 0) {
    return NextResponse.json({ error: 'ID listing tidak valid.' }, { status: 400 });
  }

  try {
    const existing = await prisma.listing.findUnique({
      where: { id: listingId },
      include: {
        project: true,
        cluster: true,
        agent: true,
        photos: { orderBy: { sortOrder: 'asc' } },
      },
    });
    if (!existing) {
      return NextResponse.json({ error: 'Listing tidak ditemukan.' }, { status: 404 });
    }

    const body = await req.json();

    const listingStatuses: AdminListingStatus[] = [
      'DRAFT',
      'APPROVED',
      'PUBLISHED',
      'ARCHIVED',
    ];
    if (body.adminStatus !== undefined && !listingStatuses.includes(body.adminStatus)) {
      return NextResponse.json({ error: 'Status listing tidak valid.' }, { status: 400 });
    }

    const targetStatus: AdminListingStatus =
      body.adminStatus !== undefined
        ? body.adminStatus
        : existing.adminStatus;

    if (!canTransitionListingStatus(existing.adminStatus, targetStatus)) {
      return NextResponse.json(
        {
          error: `Transisi status dari ${existing.adminStatus} ke ${targetStatus} tidak diizinkan (alur wajib: DRAFT -> APPROVED -> PUBLISHED -> ARCHIVED).`,
        },
        { status: 400 },
      );
    }

    const nextBasePrice =
      body.basePrice !== undefined ? (toNumber(body.basePrice) ?? 0) : Number(existing.basePrice);
    const nextIsPriceConfirmed =
      body.isPriceConfirmed !== undefined
        ? Boolean(body.isPriceConfirmed)
        : existing.isPriceConfirmed;
    const nextAvailability: AvailabilityStatus =
      body.availabilityStatus && ['AVAILABLE', 'SOLD', 'RENTED'].includes(body.availabilityStatus)
        ? body.availabilityStatus
        : existing.availabilityStatus;
    const nextAgentId =
      body.agentId !== undefined ? Number(body.agentId) : existing.agentId;

    const nextAgent =
      nextAgentId === existing.agentId
        ? existing.agent
        : await prisma.agentProfile.findUnique({ where: { id: nextAgentId } });
    if (!nextAgent) {
      return NextResponse.json({ error: 'Agen tidak ditemukan.' }, { status: 404 });
    }

    const nextPhotoUrls: string[] = Array.isArray(body.photoUrls)
      ? body.photoUrls
          .map((u: unknown) => String(u).trim())
          .filter((u: string) => u.length > 0)
          .slice(0, 10)
      : existing.photos.map((p) => p.photoUrl);

    const nextProjectName =
      body.projectName !== undefined
        ? normalizeEntityName(String(body.projectName))
        : existing.project.name;
    const nextProjectLocation =
      body.projectLocation !== undefined
        ? String(body.projectLocation).trim()
        : existing.project.location;

    if (targetStatus === 'APPROVED' || targetStatus === 'PUBLISHED') {
      const reasons: string[] = [];
      if (nextBasePrice <= 0) reasons.push('Harga dasar harus > 0');
      if (!nextIsPriceConfirmed) reasons.push('Harga harus dikonfirmasi valid');
      if (nextPhotoUrls.length < 1) reasons.push('Minimal 1 foto properti wajib ada');
      if (!isValidWhatsappNumber(nextAgent.whatsappNumber)) {
        reasons.push('Nomor WhatsApp agen tidak valid');
      }
      if (nextAvailability !== 'AVAILABLE') {
        reasons.push('Status ketersediaan harus AVAILABLE untuk disetujui/dipublish');
      }
      if (!nextProjectName || !nextProjectLocation) {
        reasons.push('Nama proyek dan lokasi wajib terisi');
      }
      if (reasons.length > 0) {
        return NextResponse.json(
          { error: `Validasi ${targetStatus} gagal: ${reasons.join('; ')}.` },
          { status: 400 },
        );
      }
    }

    const nextTransactionType: TransactionType =
      body.transactionType === 'RENT'
        ? 'RENT'
        : body.transactionType === 'SALE'
          ? 'SALE'
          : existing.transactionType;
    const nextRentPeriod: RentPeriod | null =
      nextTransactionType === 'RENT'
        ? body.rentPeriod === 'MONTHLY'
          ? 'MONTHLY'
          : body.rentPeriod === 'YEARLY'
            ? 'YEARLY'
            : existing.rentPeriod ?? 'YEARLY'
        : null;

    const updated = await prisma.$transaction(async (tx) => {
      let projectId = existing.projectId;
      if (
        nextProjectName &&
        (nextProjectName !== existing.project.name ||
          nextProjectLocation !== existing.project.location)
      ) {
        let project = await tx.project.findUnique({ where: { name: nextProjectName } });
        if (!project) {
          project = await tx.project.create({
            data: {
              name: nextProjectName,
              location: nextProjectLocation,
              developerName: body.developerName ? String(body.developerName).trim() : null,
            },
          });
        } else if (nextProjectLocation) {
          project = await tx.project.update({
            where: { id: project.id },
            data: { location: nextProjectLocation },
          });
        }
        projectId = project.id;
      }

      let clusterId = existing.clusterId;
      if (body.clusterName !== undefined) {
        const cName = normalizeEntityName(String(body.clusterName || ''));
        if (!cName) {
          clusterId = null;
        } else {
          const cluster = await tx.cluster.upsert({
            where: { projectId_name: { projectId, name: cName } },
            create: { projectId, name: cName },
            update: {},
          });
          clusterId = cluster.id;
        }
      }

      if (Array.isArray(body.photoUrls)) {
        await tx.listingPhoto.deleteMany({ where: { listingId: existing.id } });
        if (nextPhotoUrls.length > 0) {
          await tx.listingPhoto.createMany({
            data: nextPhotoUrls.map((url, idx) => ({
              listingId: existing.id,
              photoUrl: url,
              sortOrder: idx,
            })),
          });
        }
      }

      return tx.listing.update({
        where: { id: existing.id },
        data: {
          projectId,
          clusterId,
          agentId: nextAgent.id,
          titleType:
            body.titleType !== undefined ? String(body.titleType).trim() : existing.titleType,
          typeCode:
            body.typeCode !== undefined
              ? body.typeCode
                ? String(body.typeCode).trim()
                : null
              : existing.typeCode,
          propertyCategory:
            body.propertyCategory !== undefined
              ? String(body.propertyCategory).trim()
              : existing.propertyCategory,
          transactionType: nextTransactionType,
          rentPeriod: nextRentPeriod,
          landDimension:
            body.landDimension !== undefined
              ? body.landDimension
                ? String(body.landDimension).trim()
                : null
              : existing.landDimension,
          landArea:
            body.landArea !== undefined ? toNumber(body.landArea) : existing.landArea,
          buildingArea:
            body.buildingArea !== undefined
              ? toNumber(body.buildingArea)
              : existing.buildingArea,
          floors: body.floors !== undefined ? toNumber(body.floors) : existing.floors,
          bedrooms: body.bedrooms !== undefined ? toNumber(body.bedrooms) : existing.bedrooms,
          bathrooms: body.bathrooms !== undefined ? toNumber(body.bathrooms) : existing.bathrooms,
          facilities:
            Array.isArray(body.facilities)
              ? body.facilities.map((f: unknown) => String(f).trim()).filter(Boolean)
              : existing.facilities ?? [],
          basePrice: nextBasePrice,
          minDp: body.minDp !== undefined ? toNumber(body.minDp) : existing.minDp,
          priceSource:
            body.priceSource !== undefined
              ? body.priceSource
                ? String(body.priceSource).trim()
                : null
              : existing.priceSource,
          isPriceConfirmed: nextIsPriceConfirmed,
          availabilityStatus: nextAvailability,
          adminStatus: targetStatus,
          paymentMethods:
            Array.isArray(body.paymentMethods) && body.paymentMethods.length > 0
              ? body.paymentMethods.map((m: unknown) => String(m))
              : existing.paymentMethods ?? ['KPR'],
          installmentTenor:
            body.installmentTenor !== undefined
              ? toNumber(body.installmentTenor)
              : existing.installmentTenor,
          installmentDp:
            body.installmentDp !== undefined
              ? toNumber(body.installmentDp)
              : existing.installmentDp,
          isPromo: body.isPromo !== undefined ? Boolean(body.isPromo) : existing.isPromo,
          promoDetails:
            body.promoDetails !== undefined
              ? body.promoDetails
                ? String(body.promoDetails).trim()
                : null
              : existing.promoDetails,
          notes:
            body.notes !== undefined
              ? body.notes
                ? String(body.notes).trim()
                : null
              : existing.notes,
        },
        include: {
          project: true,
          cluster: true,
          agent: true,
          photos: { orderBy: { sortOrder: 'asc' } },
          highlights: { orderBy: { sortOrder: 'asc' } },
        },
      });
    });

    const priceChanged = Number(existing.basePrice) !== Number(updated.basePrice);
    const statusChanged = existing.adminStatus !== updated.adminStatus;

    await recordAuditLog({
      actorUserId: guard.user.id,
      actorRole: guard.user.role,
      action: statusChanged
        ? `LISTING_STATUS_${updated.adminStatus}`
        : priceChanged
          ? 'LISTING_PRICE_UPDATE'
          : 'LISTING_UPDATE',
      entityType: 'Listing',
      entityId: updated.id,
      oldValues: {
        basePrice: Number(existing.basePrice),
        adminStatus: existing.adminStatus,
        availabilityStatus: existing.availabilityStatus,
        agentId: existing.agentId,
      },
      newValues: {
        basePrice: Number(updated.basePrice),
        adminStatus: updated.adminStatus,
        availabilityStatus: updated.availabilityStatus,
        agentId: updated.agentId,
      },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({
      listing: {
        ...updated,
        basePrice: Number(updated.basePrice),
        minDp: updated.minDp !== null ? Number(updated.minDp) : null,
        installmentDp: updated.installmentDp !== null ? Number(updated.installmentDp) : null,
        landArea: updated.landArea !== null ? Number(updated.landArea) : null,
        buildingArea: updated.buildingArea !== null ? Number(updated.buildingArea) : null,
      },
    });
  } catch (error) {
    console.error('[admin/listings PATCH]', error);
    return NextResponse.json({ error: 'Gagal memperbarui listing.' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await requireRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const listingId = Number(id);
  if (!Number.isInteger(listingId) || listingId <= 0) {
    return NextResponse.json({ error: 'ID listing tidak valid.' }, { status: 400 });
  }

  try {
    const existing = await prisma.listing.findUnique({
      where: { id: listingId },
      select: {
        id: true,
        listingCode: true,
        titleType: true,
        basePrice: true,
        adminStatus: true,
      },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Listing tidak ditemukan.' }, { status: 404 });
    }

    if (existing.adminStatus !== 'DRAFT' && existing.adminStatus !== 'ARCHIVED') {
      return NextResponse.json(
        {
          error:
            'Hapus permanen hanya diizinkan untuk listing berstatus DRAFT atau ARCHIVED.',
        },
        { status: 400 },
      );
    }

    await prisma.listing.delete({ where: { id: existing.id } });

    await recordAuditLog({
      actorUserId: guard.user.id,
      actorRole: guard.user.role,
      action: 'LISTING_PERMANENT_DELETE',
      entityType: 'Listing',
      entityId: existing.id,
      oldValues: {
        listingCode: existing.listingCode,
        titleType: existing.titleType,
        basePrice: Number(existing.basePrice),
        adminStatus: existing.adminStatus,
      },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ deleted: true, id: existing.id });
  } catch (error) {
    console.error('[admin/listings DELETE]', error);
    return NextResponse.json({ error: 'Gagal menghapus listing.' }, { status: 500 });
  }
}

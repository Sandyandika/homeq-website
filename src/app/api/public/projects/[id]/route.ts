import { NextResponse } from "next/server";
import { AdminListingStatus, AvailabilityStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getUniqueProjectClusterNames } from "@/lib/project-listings";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const projectId = Number(id);
    if (!Number.isInteger(projectId) || projectId <= 0) {
      return NextResponse.json(
        { error: "ID proyek tidak valid." },
        { status: 400 }
      );
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        clusters: {
          orderBy: { name: "asc" },
        },
        listings: {
          where: {
            adminStatus: AdminListingStatus.PUBLISHED,
            availabilityStatus: AvailabilityStatus.AVAILABLE,
          },
          include: {
            cluster: true,
            photos: {
              orderBy: { sortOrder: "asc" },
              take: 10,
            },
            agent: {
              select: {
                id: true,
                agentCode: true,
                fullName: true,
                teamName: true,
                whatsappNumber: true,
                photoUrl: true,
              },
            },
          },
          orderBy: [{ isPromo: "desc" }, { basePrice: "asc" }],
        },
      },
    });

    if (!project) {
      return NextResponse.json(
        { error: "Proyek tidak ditemukan." },
        { status: 404 }
      );
    }

    // Bangun daftar cluster unik yang benar-benar memiliki listing aktif
    const clusterNames = getUniqueProjectClusterNames(
      project.listings.map((listing) => ({
        clusterName: listing.cluster?.name || null,
      }))
    );

    return NextResponse.json({
      project: {
        id: project.id,
        name: project.name,
        developerName: project.developerName,
        location: project.location,
        description: project.description,
      },
      clusters: clusterNames,
      listings: project.listings.map((l) => ({
        id: l.id,
        listingCode: l.listingCode,
        clusterName: l.cluster?.name || null,
        titleType: l.titleType,
        typeCode: l.typeCode,
        propertyCategory: l.propertyCategory,
        transactionType: l.transactionType,
        rentPeriod: l.rentPeriod,
        landDimension: l.landDimension,
        landArea: l.landArea ? Number(l.landArea) : null,
        buildingArea: l.buildingArea ? Number(l.buildingArea) : null,
        floors: l.floors,
        bedrooms: l.bedrooms,
        bathrooms: l.bathrooms,
        facilities: Array.isArray(l.facilities) ? l.facilities : [],
        basePrice: Number(l.basePrice),
        minDp: l.minDp ? Number(l.minDp) : null,
        paymentMethods: Array.isArray(l.paymentMethods) ? l.paymentMethods : [],
        installmentTenor: l.installmentTenor,
        installmentDp: l.installmentDp ? Number(l.installmentDp) : null,
        isPromo: l.isPromo,
        promoDetails: l.promoDetails,
        notes: l.notes,
        photos: l.photos.map((p) => p.photoUrl),
        agent: l.agent,
      })),
    });
  } catch (error) {
    console.error("Project detail error:", error);
    return NextResponse.json(
      { error: "Gagal memuat detail proyek." },
      { status: 500 }
    );
  }
}

import { notFound } from "next/navigation";
import { AdminListingStatus, AvailabilityStatus } from "@prisma/client";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  ProjectDetailClient,
  type ProjectUnitDetail,
} from "@/components/public/ProjectDetailClient";

export const dynamic = "force-dynamic";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const projectId = Number(id);
  if (!Number.isInteger(projectId) || projectId <= 0) {
    notFound();
  }

  const user = await getSessionUser();
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      listings: {
        where: {
          adminStatus: AdminListingStatus.PUBLISHED,
          availabilityStatus: AvailabilityStatus.AVAILABLE,
        },
        include: {
          cluster: true,
          photos: { orderBy: { sortOrder: "asc" }, take: 10 },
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
    notFound();
  }

  const clusters = Array.from(
    new Set(
      project.listings
        .map((l) => l.cluster?.name)
        .filter((n): n is string => Boolean(n))
    )
  );

  const listings: ProjectUnitDetail[] = project.listings.map((l) => ({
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
    facilities: Array.isArray(l.facilities) ? l.facilities.map(String) : [],
    basePrice: Number(l.basePrice),
    minDp: l.minDp ? Number(l.minDp) : null,
    paymentMethods: Array.isArray(l.paymentMethods)
      ? l.paymentMethods.map(String)
      : [],
    installmentTenor: l.installmentTenor,
    installmentDp: l.installmentDp ? Number(l.installmentDp) : null,
    isPromo: l.isPromo,
    promoDetails: l.promoDetails,
    notes: l.notes,
    photos: l.photos.map((p) => p.photoUrl),
    agent: l.agent,
  }));

  return (
    <ProjectDetailClient
      user={user}
      project={{
        id: project.id,
        name: project.name,
        developerName: project.developerName,
        location: project.location,
        description: project.description,
      }}
      clusters={clusters}
      listings={listings}
    />
  );
}

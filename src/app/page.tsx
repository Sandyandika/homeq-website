import { AdminListingStatus, AvailabilityStatus } from "@prisma/client";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { HomePortalClient } from "@/components/public/HomePortalClient";
import type { ProjectGroupCard } from "@/components/public/SearchAndResultsSection";
import type { PublicListingFlat } from "@/components/public/ToolPanelsSection";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getSessionUser();

  let projects: ProjectGroupCard[] = [];
  let flatListings: PublicListingFlat[] = [];
  let bankPrograms: {
    id: number;
    bankName: string;
    programName: string;
    projectScope: "GENERAL" | "SPECIAL";
    fixedRatePercent: number;
    fixedYears: number;
    floatingRatePercent: number;
    minTenorYears: number;
    maxTenorYears: number;
  }[] = [];
  let agents: {
    id: number;
    agentCode: string;
    fullName: string;
    teamName: string;
    whatsappNumber: string;
    photoUrl: string | null;
  }[] = [];

  try {
    const today = new Date();
    const [rawListings, rawBanks, rawAgents] = await Promise.all([
      prisma.listing.findMany({
        where: {
          adminStatus: AdminListingStatus.PUBLISHED,
          availabilityStatus: AvailabilityStatus.AVAILABLE,
        },
        include: {
          project: true,
          cluster: true,
          photos: { orderBy: { sortOrder: "asc" }, take: 1 },
          _count: { select: { photos: true } },
          agent: { select: { whatsappNumber: true } },
          highlights: {
            where: {
              isActive: true,
              startDate: { lte: today },
              endDate: { gte: today },
            },
            orderBy: { sortOrder: "asc" },
            take: 1,
          },
        },
        orderBy: [{ isPromo: "desc" }, { updatedAt: "desc" }],
      }),
      prisma.bankKprProgram.findMany({
        where: { isActive: true },
        orderBy: [{ bankName: "asc" }, { fixedRatePercent: "asc" }],
      }),
      prisma.agentProfile.findMany({
        select: {
          id: true,
          agentCode: true,
          fullName: true,
          teamName: true,
          whatsappNumber: true,
          photoUrl: true,
        },
        orderBy: { fullName: "asc" },
      }),
    ]);

    flatListings = rawListings.map((l) => ({
      id: l.id,
      listingCode: l.listingCode,
      projectId: l.projectId,
      projectName: l.project.name,
      location: l.project.location,
      clusterName: l.cluster?.name || null,
      titleType: l.titleType,
      propertyCategory: l.propertyCategory,
      transactionType: l.transactionType,
      rentPeriod: l.rentPeriod,
      basePrice: Number(l.basePrice),
      isPromo: l.isPromo,
      promoDetails: l.promoDetails,
      isFeatured: l.highlights.length > 0,
      coverPhoto: l.photos[0]?.photoUrl || null,
      photoCount: l._count.photos,
      agentWhatsappNumber: l.agent.whatsappNumber,
      bedrooms: l.bedrooms,
      bathrooms: l.bathrooms,
      floors: l.floors,
      landArea: l.landArea ? Number(l.landArea) : null,
      buildingArea: l.buildingArea ? Number(l.buildingArea) : null,
    }));

    const projectMap = new Map<number, ProjectGroupCard>();
    for (const item of flatListings.filter(
      (listing) => listing.transactionType === "SALE"
    )) {
      const existing = projectMap.get(item.projectId);
      if (!existing) {
        projectMap.set(item.projectId, {
          projectId: item.projectId,
          projectName: item.projectName,
          location: item.location,
          minPrice: item.basePrice,
          maxPrice: item.basePrice,
          unitCount: 1,
          clusters: item.clusterName ? [item.clusterName] : [],
          hasPromo: item.isPromo,
          coverPhoto: item.coverPhoto,
        });
      } else {
        existing.unitCount += 1;
        existing.minPrice = Math.min(existing.minPrice, item.basePrice);
        existing.maxPrice = Math.max(existing.maxPrice, item.basePrice);
        if (item.isPromo) existing.hasPromo = true;
        if (!existing.coverPhoto && item.coverPhoto) {
          existing.coverPhoto = item.coverPhoto;
        }
        if (item.clusterName && !existing.clusters.includes(item.clusterName)) {
          existing.clusters.push(item.clusterName);
        }
      }
    }
    projects = Array.from(projectMap.values());

    bankPrograms = rawBanks.map((b) => ({
      id: b.id,
      bankName: b.bankName,
      programName: b.programName,
      projectScope: b.projectScope,
      fixedRatePercent: Number(b.fixedRatePercent),
      fixedYears: b.fixedYears,
      floatingRatePercent: Number(b.floatingRatePercent),
      minTenorYears: b.minTenorYears,
      maxTenorYears: b.maxTenorYears,
    }));

    agents = rawAgents;
  } catch {
    // Saat database belum terkoneksi saat build/preview awal, tampilkan state kosong yang aman
  }

  return (
    <HomePortalClient
      user={user}
      initialProjects={projects}
      initialListings={flatListings}
      bankPrograms={bankPrograms}
      agents={agents}
    />
  );
}

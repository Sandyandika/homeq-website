import { NextResponse } from "next/server";
import { AdminListingStatus, AvailabilityStatus, Prisma, TransactionType } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") || "").trim();
    const transactionTypeParam = searchParams.get("transactionType");
    const location = (searchParams.get("location") || "").trim();
    const propertyCategory = (searchParams.get("propertyCategory") || "").trim();
    const minBudget = Number(searchParams.get("minBudget") || "0");
    const maxBudget = Number(searchParams.get("maxBudget") || "0");
    const paymentMethod = (searchParams.get("paymentMethod") || "").trim();
    const rentPeriod = searchParams.get("rentPeriod");
    const isPromoOnly = searchParams.get("isPromo") === "true";
    const featuredOnly = searchParams.get("featured") === "true";

    const where: Prisma.ListingWhereInput = {
      adminStatus: AdminListingStatus.PUBLISHED,
      availabilityStatus: AvailabilityStatus.AVAILABLE,
    };

    if (
      transactionTypeParam === TransactionType.SALE ||
      transactionTypeParam === TransactionType.RENT
    ) {
      where.transactionType = transactionTypeParam;
    }

    if (location) {
      where.project = {
        location: { contains: location },
      };
    }

    if (propertyCategory) {
      where.propertyCategory = propertyCategory;
    }

    if (minBudget > 0 || maxBudget > 0) {
      where.basePrice = {};
      if (minBudget > 0) where.basePrice.gte = minBudget;
      if (maxBudget > 0) where.basePrice.lte = maxBudget;
    }

    if (rentPeriod === "MONTHLY" || rentPeriod === "YEARLY") {
      where.rentPeriod = rentPeriod;
    }

    if (isPromoOnly) {
      where.isPromo = true;
    }

    if (featuredOnly) {
      const today = new Date();
      where.highlights = {
        some: {
          isActive: true,
          startDate: { lte: today },
          endDate: { gte: today },
        },
      };
    }

    if (q) {
      where.OR = [
        { titleType: { contains: q } },
        { listingCode: { contains: q } },
        { propertyCategory: { contains: q } },
        { project: { name: { contains: q } } },
        { project: { location: { contains: q } } },
        { cluster: { name: { contains: q } } },
      ];
    }

    const listings = await prisma.listing.findMany({
      where,
      include: {
        project: true,
        cluster: true,
        agent: {
          select: {
            id: true,
            fullName: true,
            agentCode: true,
            teamName: true,
            whatsappNumber: true,
            photoUrl: true,
          },
        },
        photos: {
          orderBy: { sortOrder: "asc" },
          take: 1,
        },
        highlights: {
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
          take: 1,
        },
      },
      orderBy: [{ isPromo: "desc" }, { updatedAt: "desc" }],
    });

    // Filter metode pembayaran di aplikasi (karena disimpan sebagai JSON array)
    const filtered = paymentMethod
      ? listings.filter((item) => {
          const methods = Array.isArray(item.paymentMethods)
            ? item.paymentMethods.map(String)
            : [];
          return methods.includes(paymentMethod);
        })
      : listings;

    // Jika mode promo/featured list flat untuk widget, kembalikan juga flat items
    const flatListings = filtered.map((l) => ({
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
      landArea: l.landArea ? Number(l.landArea) : null,
      buildingArea: l.buildingArea ? Number(l.buildingArea) : null,
      bedrooms: l.bedrooms,
      bathrooms: l.bathrooms,
      isPromo: l.isPromo,
      promoDetails: l.promoDetails,
      isFeatured: l.highlights.length > 0,
      coverPhoto: l.photos[0]?.photoUrl || null,
      paymentMethods: Array.isArray(l.paymentMethods) ? l.paymentMethods : [],
      agent: l.agent,
    }));

    // Pengelompokan hierarki Proyek -> Cluster -> Tipe (1 kartu per project_id)
    const projectMap = new Map<
      number,
      {
        projectId: number;
        projectName: string;
        developerName: string | null;
        location: string;
        minPrice: number;
        maxPrice: number;
        unitCount: number;
        clusters: string[];
        hasPromo: boolean;
        coverPhoto: string | null;
        representative: (typeof flatListings)[number];
      }
    >();

    for (const item of flatListings) {
      const existing = projectMap.get(item.projectId);
      if (!existing) {
        projectMap.set(item.projectId, {
          projectId: item.projectId,
          projectName: item.projectName,
          developerName: null,
          location: item.location,
          minPrice: item.basePrice,
          maxPrice: item.basePrice,
          unitCount: 1,
          clusters: item.clusterName ? [item.clusterName] : [],
          hasPromo: item.isPromo,
          coverPhoto: item.coverPhoto,
          representative: item,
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

    return NextResponse.json({
      projects: Array.from(projectMap.values()),
      listings: flatListings,
    });
  } catch (error) {
    console.error("Public properties error:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar properti." },
      { status: 500 }
    );
  }
}

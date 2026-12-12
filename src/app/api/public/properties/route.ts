import { NextResponse } from "next/server";
import { AdminListingStatus, AvailabilityStatus, Prisma, TransactionType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { matchesSaleAffordability } from "@/lib/property-search";
import { groupListingsByProject } from "@/lib/project-listings";

function parseOptionalNumber(value: string | null): number | null {
  if (value === null || value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") || "").trim();
    const transactionTypeParam = searchParams.get("transactionType");
    const location = (searchParams.get("location") || "").trim();
    const propertyCategory = (searchParams.get("propertyCategory") || "").trim();
    const minBudget = parseOptionalNumber(searchParams.get("minBudget"));
    const maxBudget = parseOptionalNumber(searchParams.get("maxBudget"));
    const paymentMethod = (searchParams.get("paymentMethod") || "").trim();
    const rentPeriod = searchParams.get("rentPeriod");
    const downPaymentPercent = parseOptionalNumber(
      searchParams.get("dpPercent")
    );
    const targetMonthlyPayment = parseOptionalNumber(
      searchParams.get("targetInstallment")
    );
    const tenorYears = parseOptionalNumber(searchParams.get("tenorYears"));
    const isPromoOnly = searchParams.get("isPromo") === "true";
    const featuredOnly = searchParams.get("featured") === "true";

    if (
      [minBudget, maxBudget].some(
        (value) => value !== null && (!Number.isFinite(value) || value < 0)
      ) ||
      (minBudget !== null &&
        maxBudget !== null &&
        minBudget > maxBudget) ||
      (paymentMethod !== "" &&
        !["KPR", "Cash", "Installment"].includes(paymentMethod)) ||
      (downPaymentPercent !== null &&
        (!Number.isFinite(downPaymentPercent) ||
          downPaymentPercent <= 0 ||
          downPaymentPercent > 99)) ||
      (targetMonthlyPayment !== null &&
        (!Number.isFinite(targetMonthlyPayment) ||
          targetMonthlyPayment <= 0)) ||
      (tenorYears !== null &&
        (!Number.isInteger(tenorYears) || tenorYears <= 0 || tenorYears > 40)) ||
      (transactionTypeParam !== null &&
        transactionTypeParam !== TransactionType.SALE &&
        transactionTypeParam !== TransactionType.RENT) ||
      (rentPeriod !== null &&
        rentPeriod !== "MONTHLY" &&
        rentPeriod !== "YEARLY") ||
      ((downPaymentPercent !== null || targetMonthlyPayment !== null) &&
        transactionTypeParam !== TransactionType.SALE)
    ) {
      return NextResponse.json(
        { error: "Filter pencarian tidak valid." },
        { status: 400 }
      );
    }

    if (
      targetMonthlyPayment !== null &&
      paymentMethod !== "" &&
      paymentMethod !== "KPR"
    ) {
      return NextResponse.json(
        {
          error:
            "Target cicilan bulanan hanya dapat digunakan dengan metode KPR.",
        },
        { status: 400 }
      );
    }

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

    if (
      (minBudget !== null && minBudget > 0) ||
      (maxBudget !== null && maxBudget > 0)
    ) {
      where.basePrice = {};
      if (minBudget !== null && minBudget > 0) {
        where.basePrice.gte = minBudget;
      }
      if (maxBudget !== null && maxBudget > 0) {
        where.basePrice.lte = maxBudget;
      }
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

    const selectedTenor = tenorYears ?? 15;
    const [listings, eligiblePrograms] = await Promise.all([
      prisma.listing.findMany({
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
      }),
      targetMonthlyPayment !== null
        ? prisma.bankKprProgram.findMany({
            where: {
              isActive: true,
              minTenorYears: { lte: selectedTenor },
              maxTenorYears: { gte: selectedTenor },
            },
            select: { fixedRatePercent: true },
            orderBy: { fixedRatePercent: "asc" },
            take: 1,
          })
        : Promise.resolve([]),
    ]);

    if (targetMonthlyPayment !== null && eligiblePrograms.length === 0) {
      return NextResponse.json(
        {
          error:
            "Tidak ada program KPR aktif yang mendukung tenor tersebut.",
        },
        { status: 422 }
      );
    }

    // Filter metode pembayaran di aplikasi (karena disimpan sebagai JSON array)
    const selectedRate =
      eligiblePrograms.length > 0
        ? Number(eligiblePrograms[0].fixedRatePercent)
        : null;
    const filtered = listings.filter((item) => {
      const methods = Array.isArray(item.paymentMethods)
        ? item.paymentMethods.map(String)
        : [];
      if (paymentMethod && !methods.includes(paymentMethod)) return false;

      if (transactionTypeParam !== TransactionType.SALE) return true;
      if (downPaymentPercent === null && targetMonthlyPayment === null) {
        return true;
      }

      return matchesSaleAffordability({
        basePrice: Number(item.basePrice),
        minDp: item.minDp === null ? null : Number(item.minDp),
        paymentMethods: methods,
        downPaymentPercent: downPaymentPercent ?? 20,
        targetMonthlyPayment,
        tenorYears: selectedTenor,
        annualRatePercent: selectedRate,
      });
    });

    // Jika mode promo/featured list flat untuk widget, kembalikan juga flat items
    const flatListings = filtered.map((l) => ({
      id: l.id,
      listingCode: l.listingCode,
      projectId: l.projectId,
      projectName: l.project.name,
      developerName: l.project.developerName,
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

    return NextResponse.json({
      projects: groupListingsByProject(flatListings),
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

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { calculateAnnuityMonthlyInstallment } from "@/lib/format";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const bankProgramId = Number(body?.bankProgramId);
    const propertyPrice = Number(body?.propertyPrice);
    const dpAmount = Number(body?.dpAmount);
    const tenorYears = Number(body?.tenorYears);
    const listingId = body?.listingId ? Number(body.listingId) : null;
    const leadName = body?.leadName ? String(body.leadName).trim() : null;
    const leadPhone = body?.leadPhone ? String(body.leadPhone).trim() : null;
    const leadConsent = Boolean(body?.leadConsent);

    if (
      !Number.isInteger(bankProgramId) ||
      propertyPrice <= 0 ||
      dpAmount < 0 ||
      dpAmount >= propertyPrice ||
      tenorYears <= 0
    ) {
      return NextResponse.json(
        { error: "Parameter simulasi KPR tidak valid." },
        { status: 400 }
      );
    }

    const program = await prisma.bankKprProgram.findUnique({
      where: { id: bankProgramId },
    });

    if (!program || !program.isActive) {
      return NextResponse.json(
        { error: "Program suku bunga bank tidak ditemukan." },
        { status: 404 }
      );
    }

    if (
      !Number.isInteger(tenorYears) ||
      tenorYears < program.minTenorYears ||
      tenorYears > program.maxTenorYears
    ) {
      return NextResponse.json(
        {
          error: `Tenor KPR harus antara ${program.minTenorYears} hingga ${program.maxTenorYears} tahun untuk program ini.`,
        },
        { status: 400 }
      );
    }

    let validListingId: number | null = null;
    if (listingId !== null) {
      if (!Number.isInteger(listingId) || listingId <= 0) {
        return NextResponse.json(
          { error: "ID listing tidak valid." },
          { status: 400 }
        );
      }

      const listing = await prisma.listing.findUnique({
        where: { id: listingId },
        select: { id: true, minDp: true },
      });

      if (!listing) {
        return NextResponse.json(
          { error: "Listing tidak ditemukan." },
          { status: 404 }
        );
      }

      if (listing.minDp !== null && dpAmount < Number(listing.minDp)) {
        return NextResponse.json(
          {
            error: `DP minimal untuk properti ini adalah Rp ${Number(listing.minDp).toLocaleString("id-ID")}.`,
          },
          { status: 400 }
        );
      }

      validListingId = listing.id;
    }

    const principal = propertyPrice - dpAmount;
    const estimatedMonthlyInstallment = calculateAnnuityMonthlyInstallment(
      principal,
      Number(program.fixedRatePercent),
      tenorYears
    );

    const record = await prisma.kprSimulationLog.create({
      data: {
        listingId: validListingId,
        bankProgramId: program.id,
        propertyPrice,
        dpAmount,
        tenorYears,
        estimatedMonthlyInstallment,
        leadName,
        leadPhone,
        leadConsent,
      },
    });

    return NextResponse.json(
      {
        id: record.id,
        principal,
        estimatedMonthlyInstallment,
        fixedRatePercent: Number(program.fixedRatePercent),
        fixedYears: program.fixedYears,
        floatingRatePercent: Number(program.floatingRatePercent),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("KPR simulation log error:", error);
    return NextResponse.json(
      { error: "Gagal mencatat simulasi KPR." },
      { status: 500 }
    );
  }
}

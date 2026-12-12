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

    const principal = propertyPrice - dpAmount;
    const estimatedMonthlyInstallment = calculateAnnuityMonthlyInstallment(
      principal,
      Number(program.fixedRatePercent),
      tenorYears
    );

    const record = await prisma.kprSimulationLog.create({
      data: {
        listingId: listingId && Number.isInteger(listingId) ? listingId : null,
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

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const programs = await prisma.bankKprProgram.findMany({
      where: { isActive: true },
      orderBy: [{ bankName: "asc" }, { fixedRatePercent: "asc" }],
    });

    return NextResponse.json({
      programs: programs.map((p) => ({
        id: p.id,
        bankName: p.bankName,
        programName: p.programName,
        projectScope: p.projectScope,
        fixedRatePercent: Number(p.fixedRatePercent),
        fixedYears: p.fixedYears,
        floatingRatePercent: Number(p.floatingRatePercent),
        minTenorYears: p.minTenorYears,
        maxTenorYears: p.maxTenorYears,
      })),
    });
  } catch (error) {
    console.error("Public banks error:", error);
    return NextResponse.json(
      { error: "Gagal memuat program suku bunga bank." },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const agents = await prisma.agentProfile.findMany({
      select: {
        id: true,
        agentCode: true,
        fullName: true,
        teamName: true,
        whatsappNumber: true,
        photoUrl: true,
      },
      orderBy: { fullName: "asc" },
    });

    return NextResponse.json({ agents });
  } catch (error) {
    console.error("Public marketing error:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar marketing." },
      { status: 500 }
    );
  }
}

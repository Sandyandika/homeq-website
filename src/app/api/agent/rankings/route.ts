import { UserRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildRankingLeaderboards } from "@/lib/rankings";

export async function GET() {
  const guard = await requireRole([UserRole.AGENT, UserRole.ADMIN]);
  if (!guard.ok) return guard.response;

  try {
    const [records, agentProfile] = await Promise.all([
      prisma.agentRanking.findMany({
        orderBy: [{ recordedDate: "desc" }, { id: "desc" }],
        select: {
          agentId: true,
          category: true,
          metricValue: true,
          agent: {
            select: {
              id: true,
              agentCode: true,
              fullName: true,
              teamName: true,
              photoUrl: true,
            },
          },
        },
      }),
      prisma.agentProfile.findUnique({
        where: { userId: guard.user.id },
        select: {
          agentCode: true,
          fullName: true,
          teamName: true,
          photoUrl: true,
        },
      }),
    ]);

    const leaderboards = buildRankingLeaderboards(
      records.map((record) => ({
        ...record,
        metricValue: Number(record.metricValue),
      }))
    );

    return NextResponse.json({ leaderboards, agentProfile });
  } catch (error) {
    console.error("[api/agent/rankings GET]", error);
    return NextResponse.json(
      { error: "Gagal memuat peringkat agen." },
      { status: 500 }
    );
  }
}

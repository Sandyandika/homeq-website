import { UserRole } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildRankingLeaderboards } from "@/lib/rankings";

export async function GET(request: NextRequest) {
  const guard = await requireRole([UserRole.AGENT, UserRole.ADMIN]);
  if (!guard.ok) return guard.response;

  try {
    const searchParams = request.nextUrl.searchParams;
    const periodParam = searchParams.get("period")?.trim() || "";
    const teamParam = searchParams.get("team")?.trim() || "";

    const whereClause = {
      ...(periodParam ? { periodLabel: periodParam } : {}),
      ...(teamParam ? { agent: { teamName: teamParam } } : {}),
    };

    const [records, allPeriods, allTeams, agentProfile] = await Promise.all([
      prisma.agentRanking.findMany({
        where: whereClause,
        orderBy: [{ recordedDate: "desc" }, { id: "desc" }],
        select: {
          agentId: true,
          category: true,
          metricValue: true,
          periodLabel: true,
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
      prisma.agentRanking.findMany({
        distinct: ["periodLabel"],
        select: { periodLabel: true },
        orderBy: { periodLabel: "desc" },
      }),
      prisma.agentProfile.findMany({
        distinct: ["teamName"],
        select: { teamName: true },
        orderBy: { teamName: "asc" },
      }),
      prisma.agentProfile.findUnique({
        where: { userId: guard.user.id },
        select: {
          id: true,
          agentCode: true,
          fullName: true,
          teamName: true,
          whatsappNumber: true,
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

    return NextResponse.json({
      leaderboards,
      agentProfile,
      filters: {
        periods: allPeriods.map((p) => p.periodLabel),
        teams: allTeams.map((t) => t.teamName),
      },
    });
  } catch (error) {
    console.error("[api/agent/rankings GET]", error);
    return NextResponse.json(
      { error: "Gagal memuat peringkat agen." },
      { status: 500 }
    );
  }
}

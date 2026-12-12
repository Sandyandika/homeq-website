import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ user: null }, { status: 200 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      memberProfile: {
        select: {
          referralCode: true,
          validReferralsCount: true,
          validTransactionsCount: true,
          lotteryTickets: true,
        },
      },
      agentProfile: {
        select: {
          id: true,
          agentCode: true,
          fullName: true,
          teamName: true,
          photoUrl: true,
        },
      },
    },
  });

  if (!user || !user.isActive) {
    return NextResponse.json({ user: null }, { status: 200 });
  }

  return NextResponse.json({ user }, { status: 200 });
}

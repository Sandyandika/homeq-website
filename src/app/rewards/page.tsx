import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { RewardsDashboardClient } from "@/components/public/RewardsDashboardClient";

export const dynamic = "force-dynamic";

export default async function RewardsPage() {
  const session = await getSessionUser();
  if (!session) {
    redirect("/login?redirect=/rewards");
  }
  if (session.role !== "MEMBER") {
    redirect(session.role === "ADMIN" ? "/admin" : "/agent");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.id },
    include: { memberProfile: true },
  });

  if (!user || !user.memberProfile) {
    redirect("/login");
  }

  return (
    <RewardsDashboardClient
      member={{
        name: user.name,
        email: user.email,
        referralCode: user.memberProfile.referralCode,
        validReferralsCount: user.memberProfile.validReferralsCount,
        validTransactionsCount: user.memberProfile.validTransactionsCount,
        lotteryTickets: user.memberProfile.lotteryTickets,
      }}
    />
  );
}

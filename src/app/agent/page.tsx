import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import AgentDashboardClient from "@/components/agent/AgentDashboardClient";
import { getAgentDashboardRedirect } from "@/lib/role-access";

export const dynamic = "force-dynamic";

export default async function AgentPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?redirect=%2Fagent");

  const redirectPath = getAgentDashboardRedirect(user.role);
  if (redirectPath) redirect(redirectPath);

  return <AgentDashboardClient viewerName={user.name} />;
}

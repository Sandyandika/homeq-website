import type { UserRole } from "@prisma/client";

export function hasAllowedRole(
  role: UserRole | null,
  allowedRoles: readonly UserRole[]
): boolean {
  return role !== null && allowedRoles.includes(role);
}

export function getRoleGuardStatus(
  role: UserRole | null,
  allowedRoles: readonly UserRole[]
): 401 | 403 | null {
  if (role === null) return 401;
  return hasAllowedRole(role, allowedRoles) ? null : 403;
}

export function getAgentDashboardRedirect(
  role: UserRole
): string | null {
  return hasAllowedRole(role, ["AGENT", "ADMIN"]) ? null : "/rewards";
}

export function getPostLoginPath(role: UserRole): string {
  if (role === "ADMIN") return "/admin";
  if (role === "AGENT") return "/agent";
  return "/rewards";
}

import assert from "node:assert/strict";
import test from "node:test";
import type { UserRole } from "@prisma/client";
import { getRoleGuardResponse } from "@/lib/auth";
import {
  getAgentDashboardRedirect,
  getPostLoginPath,
  getRoleGuardStatus,
  hasAllowedRole,
} from "@/lib/role-access";

test("agent dashboard allows agents and admins only", () => {
  assert.equal(getAgentDashboardRedirect("AGENT"), null);
  assert.equal(getAgentDashboardRedirect("ADMIN"), null);
  assert.equal(getAgentDashboardRedirect("MEMBER"), "/rewards");
});

test("agent ranking API role guard excludes members and guests", () => {
  const allowedRoles: UserRole[] = ["AGENT", "ADMIN"];

  assert.equal(hasAllowedRole("AGENT", allowedRoles), true);
  assert.equal(hasAllowedRole("ADMIN", allowedRoles), true);
  assert.equal(hasAllowedRole("MEMBER", allowedRoles), false);
  assert.equal(hasAllowedRole(null, allowedRoles), false);
  assert.equal(getRoleGuardStatus(null, ["ADMIN"]), 401);
  assert.equal(getRoleGuardStatus("AGENT", ["ADMIN"]), 403);
  assert.equal(getRoleGuardStatus("ADMIN", ["ADMIN"]), null);
});

test("API role guard responses return HTTP 401 for guests and 403 for disallowed roles", () => {
  assert.equal(getRoleGuardResponse(null, ["ADMIN"])?.status, 401);
  assert.equal(getRoleGuardResponse("AGENT", ["ADMIN"])?.status, 403);
  assert.equal(getRoleGuardResponse("ADMIN", ["ADMIN"]), null);
});

test("login routes agents to the agent dashboard", () => {
  assert.equal(getPostLoginPath("AGENT"), "/agent");
  assert.equal(getPostLoginPath("ADMIN"), "/admin");
  assert.equal(getPostLoginPath("MEMBER"), "/rewards");
});

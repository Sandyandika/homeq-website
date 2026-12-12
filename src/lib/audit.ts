import type { Prisma, UserRole } from "@prisma/client";
import { headers } from "next/headers";
import { prisma } from "./prisma";

export interface AuditLogInput {
  actorUserId: number;
  actorRole: UserRole;
  action: string;
  entityType: string;
  entityId: string | number;
  oldValues?: Prisma.InputJsonValue | null;
  newValues?: Prisma.InputJsonValue | null;
  ipAddress?: string | null;
}

/**
 * Mengambil alamat IP klien dari header request Next.js.
 */
export async function getClientIp(): Promise<string | null> {
  try {
    const hdrs = await headers();
    const forwarded = hdrs.get("x-forwarded-for");
    if (forwarded) {
      return forwarded.split(",")[0]?.trim() || null;
    }
    return hdrs.get("x-real-ip") || null;
  } catch {
    return null;
  }
}

/**
 * Mencatat aktivitas mutasi penting ke tabel audit_logs (append-only).
 */
export async function recordAuditLog(input: AuditLogInput): Promise<void> {
  const ip = input.ipAddress ?? (await getClientIp());

  await prisma.auditLog.create({
    data: {
      actorUserId: input.actorUserId,
      actorRole: input.actorRole,
      action: input.action,
      entityType: input.entityType,
      entityId: String(input.entityId),
      oldValues: input.oldValues ?? undefined,
      newValues: input.newValues ?? undefined,
      ipAddress: ip,
    },
  });
}

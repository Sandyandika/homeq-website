import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const guard = await requireRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(req.url);
  const entityType = searchParams.get('entityType')?.trim();
  const q = searchParams.get('q')?.trim();

  const where: Prisma.AuditLogWhereInput = {};
  if (entityType && entityType !== 'ALL') {
    where.entityType = entityType;
  }
  if (q) {
    where.OR = [
      { action: { contains: q } },
      { entityType: { contains: q } },
      { entityId: { contains: q } },
      { actor: { name: { contains: q } } },
    ];
  }

  try {
    const [logs, total, actions, entities, actors] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: 150,
        include: {
          actor: { select: { id: true, name: true, email: true, role: true } },
        },
      }),
      prisma.auditLog.count({ where }),
      prisma.auditLog.groupBy({ by: ['action'], where }),
      prisma.auditLog.groupBy({ by: ['entityType'], where }),
      prisma.auditLog.groupBy({ by: ['actorUserId'], where }),
    ]);

    return NextResponse.json({
      logs,
      summary: {
        total,
        actionTypes: actions.length,
        entityTypes: entities.length,
        actors: actors.length,
      },
    });
  } catch (error) {
    console.error('[admin/audit-logs GET]', error);
    return NextResponse.json({ error: 'Gagal memuat audit log.' }, { status: 500 });
  }
}

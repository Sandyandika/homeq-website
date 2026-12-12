import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';

export async function GET() {
  const guard = await requireRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  try {
    const [projects, agents] = await Promise.all([
      prisma.project.findMany({
        orderBy: { name: 'asc' },
        include: {
          clusters: {
            orderBy: { name: 'asc' },
            select: { id: true, name: true },
          },
        },
      }),
      prisma.agentProfile.findMany({
        orderBy: { fullName: 'asc' },
        select: {
          id: true,
          agentCode: true,
          fullName: true,
          teamName: true,
          whatsappNumber: true,
        },
      }),
    ]);

    return NextResponse.json({ projects, agents });
  } catch (error) {
    console.error('[admin/projects GET]', error);
    return NextResponse.json(
      { error: 'Gagal memuat data proyek dan agen.' },
      { status: 500 },
    );
  }
}

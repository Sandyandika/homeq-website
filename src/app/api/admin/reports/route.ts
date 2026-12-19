import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';
import { recordAuditLog } from '@/lib/audit';

function getClientIp(req: NextRequest): string | null {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null;
}

export async function GET(req: NextRequest) {
  const guard = await requireRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(req.url);
  const dateParam = searchParams.get('date');

  try {
    const where = dateParam ? { reportDate: new Date(dateParam) } : undefined;
    const [reports, total, completed] = await Promise.all([
      prisma.adminWorkReport.findMany({
        where,
        orderBy: [{ reportDate: 'desc' }, { id: 'desc' }],
        take: 100,
        include: {
          admin: { select: { id: true, name: true, email: true } },
        },
      }),
      prisma.adminWorkReport.count({ where }),
      prisma.adminWorkReport.count({
        where: { ...where, isCompleted: true },
      }),
    ]);

    return NextResponse.json({
      reports: reports.map((r) => ({
        ...r,
        reportDate: r.reportDate.toISOString().slice(0, 10),
      })),
      summary: { total, completed, pending: total - completed },
    });
  } catch (error) {
    console.error('[admin/reports GET]', error);
    return NextResponse.json({ error: 'Gagal memuat report kerja admin.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const guard = await requireRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  try {
    const body = await req.json();
    const taskTitle = String(body.taskTitle || '').trim();
    const reportDate = new Date(String(body.reportDate || new Date().toISOString().slice(0, 10)));
    const status = String(body.status || 'Belum dikerjakan').trim();
    const isCompleted = Boolean(body.isCompleted);
    const notes = body.notes ? String(body.notes).trim() : null;

    if (!taskTitle || Number.isNaN(reportDate.getTime())) {
      return NextResponse.json(
        { error: 'Judul tugas dan tanggal laporan wajib valid.' },
        { status: 400 },
      );
    }

    const created = await prisma.adminWorkReport.create({
      data: {
        reportDate,
        taskTitle,
        status: isCompleted ? 'Selesai' : status,
        isCompleted,
        notes,
        adminId: guard.user.id,
      },
      include: { admin: { select: { id: true, name: true, email: true } } },
    });

    await recordAuditLog({
      actorUserId: guard.user.id,
      actorRole: guard.user.role,
      action: 'WORK_REPORT_CREATE',
      entityType: 'AdminWorkReport',
      entityId: created.id,
      newValues: { taskTitle: created.taskTitle, status: created.status },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json(
      {
        report: {
          ...created,
          reportDate: created.reportDate.toISOString().slice(0, 10),
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error('[admin/reports POST]', error);
    return NextResponse.json({ error: 'Gagal menambah tugas report kerja.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const guard = await requireRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  try {
    const body = await req.json();
    const id = Number(body.id);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: 'ID report tidak valid.' }, { status: 400 });
    }

    const existing = await prisma.adminWorkReport.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Report tidak ditemukan.' }, { status: 404 });
    }

    const isCompleted =
      body.isCompleted !== undefined ? Boolean(body.isCompleted) : existing.isCompleted;
    const status =
      body.status !== undefined
        ? String(body.status).trim()
        : isCompleted
          ? 'Selesai'
          : 'Sedang dikerjakan';

    const updated = await prisma.adminWorkReport.update({
      where: { id },
      data: {
        isCompleted,
        status,
        notes: body.notes !== undefined ? String(body.notes).trim() : existing.notes,
      },
      include: { admin: { select: { id: true, name: true, email: true } } },
    });

    await recordAuditLog({
      actorUserId: guard.user.id,
      actorRole: guard.user.role,
      action: 'WORK_REPORT_UPDATE',
      entityType: 'AdminWorkReport',
      entityId: updated.id,
      oldValues: { isCompleted: existing.isCompleted, status: existing.status },
      newValues: { isCompleted: updated.isCompleted, status: updated.status },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({
      report: {
        ...updated,
        reportDate: updated.reportDate.toISOString().slice(0, 10),
      },
    });
  } catch (error) {
    console.error('[admin/reports PATCH]', error);
    return NextResponse.json({ error: 'Gagal memperbarui status report.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const guard = await requireRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(req.url);
  const id = Number(searchParams.get('id'));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: 'ID report tidak valid.' }, { status: 400 });
  }

  try {
    const deleted = await prisma.adminWorkReport.delete({ where: { id } });
    await recordAuditLog({
      actorUserId: guard.user.id,
      actorRole: guard.user.role,
      action: 'WORK_REPORT_DELETE',
      entityType: 'AdminWorkReport',
      entityId: deleted.id,
      oldValues: { taskTitle: deleted.taskTitle },
      ipAddress: getClientIp(req),
    });
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error('[admin/reports DELETE]', error);
    return NextResponse.json({ error: 'Gagal menghapus tugas.' }, { status: 500 });
  }
}

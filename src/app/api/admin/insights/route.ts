import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const guard = await requireRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(req.url);
  const daysRaw = Number(searchParams.get('days') || 30);
  const days = [7, 30, 90, 365].includes(daysRaw) ? daysRaw : 30;

  const since = new Date();
  since.setDate(since.getDate() - days);

  try {
    const [events, simulations, publishedListingsCount] = await Promise.all([
      prisma.websiteEvent.findMany({
        where: { createdAt: { gte: since } },
        include: {
          listing: {
            select: {
              id: true,
              titleType: true,
              project: { select: { id: true, name: true } },
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.kprSimulationLog.findMany({
        where: { createdAt: { gte: since } },
        include: {
          bankProgram: { select: { id: true, bankName: true, programName: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.listing.count({
        where: { adminStatus: 'PUBLISHED', availabilityStatus: 'AVAILABLE' },
      }),
    ]);

    let pageViews = 0;
    let listingViews = 0;
    let whatsappClicks = 0;
    let searchFilters = 0;

    const projectMap = new Map<string, { name: string; views: number; waClicks: number }>();
    const dailyMap = new Map<string, { date: string; views: number; waClicks: number; kpr: number }>();

    for (const ev of events) {
      const dateKey = ev.createdAt.toISOString().slice(0, 10);
      const dayRow = dailyMap.get(dateKey) || { date: dateKey, views: 0, waClicks: 0, kpr: 0 };

      if (ev.eventType === 'PAGE_VIEW') {
        pageViews += 1;
        dayRow.views += 1;
      } else if (ev.eventType === 'LISTING_VIEW') {
        listingViews += 1;
        dayRow.views += 1;
      } else if (ev.eventType === 'WHATSAPP_CLICK') {
        whatsappClicks += 1;
        dayRow.waClicks += 1;
      } else if (ev.eventType === 'SEARCH_FILTER') {
        searchFilters += 1;
      }
      dailyMap.set(dateKey, dayRow);

      if (ev.listing?.project?.name) {
        const pName = ev.listing.project.name;
        const pRow = projectMap.get(pName) || { name: pName, views: 0, waClicks: 0 };
        if (ev.eventType === 'LISTING_VIEW') pRow.views += 1;
        if (ev.eventType === 'WHATSAPP_CLICK') pRow.waClicks += 1;
        projectMap.set(pName, pRow);
      }
    }

    const bankMap = new Map<
      number,
      { bankName: string; programName: string; simulations: number }
    >();
    let leadsWithConsent = 0;

    for (const sim of simulations) {
      if (sim.leadConsent && sim.leadPhone) leadsWithConsent += 1;
      const dateKey = sim.createdAt.toISOString().slice(0, 10);
      const dayRow = dailyMap.get(dateKey) || { date: dateKey, views: 0, waClicks: 0, kpr: 0 };
      dayRow.kpr += 1;
      dailyMap.set(dateKey, dayRow);

      const bRow = bankMap.get(sim.bankProgramId) || {
        bankName: sim.bankProgram.bankName,
        programName: sim.bankProgram.programName,
        simulations: 0,
      };
      bRow.simulations += 1;
      bankMap.set(sim.bankProgramId, bRow);
    }

    const topProjects = Array.from(projectMap.values())
      .sort((a, b) => b.views + b.waClicks - (a.views + a.waClicks))
      .slice(0, 10);

    const topBanks = Array.from(bankMap.values())
      .sort((a, b) => b.simulations - a.simulations)
      .slice(0, 10);

    const dailyTrend = Array.from(dailyMap.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14);

    return NextResponse.json({
      days,
      summary: {
        pageViews,
        listingViews,
        whatsappClicks,
        searchFilters,
        kprSimulations: simulations.length,
        leadsWithConsent,
        publishedListingsCount,
      },
      topProjects,
      topBanks,
      dailyTrend,
      recentLeads: simulations
        .filter((s) => s.leadConsent && s.leadPhone)
        .slice(0, 15)
        .map((s) => ({
          id: s.id,
          leadName: s.leadName,
          leadPhone: s.leadPhone,
          propertyPrice: Number(s.propertyPrice),
          estimatedMonthlyInstallment: Number(s.estimatedMonthlyInstallment),
          bankName: s.bankProgram.bankName,
          programName: s.bankProgram.programName,
          createdAt: s.createdAt.toISOString(),
        })),
    });
  } catch (error) {
    console.error('[admin/insights GET]', error);
    return NextResponse.json({ error: 'Gagal memuat data insight.' }, { status: 500 });
  }
}

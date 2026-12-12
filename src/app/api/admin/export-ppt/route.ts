import { NextRequest, NextResponse } from 'next/server';
import PptxGenJS from 'pptxgenjs';
import { requireRole } from '@/lib/auth';

const CATEGORY_LABELS: Record<string, string> = {
  BEST_LISTING: 'Best Listing',
  BEST_UNIT: 'Best Unit',
  BEST_ACHIEVEMENT: 'Best Achievement',
  BEST_SELLING: 'Best Selling',
};

export async function POST(req: NextRequest) {
  const guard = await requireRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  try {
    const body = await req.json();
    const type = body.type === 'insight' ? 'insight' : 'ranking';

    const pptx = new PptxGenJS();
    pptx.layout = 'LAYOUT_WIDE';
    pptx.author = 'HomeQ by Times Property';

    if (type === 'ranking') {
      pptx.title = 'Laporan Peringkat Agent HomeQ';
      const periodLabel = String(body.periodLabel || 'Bulanan');
      const leaderboards = (body.leaderboards || {}) as Record<
        string,
        {
          agentCode: string;
          fullName: string;
          teamName: string;
          totalValue: number;
        }[]
      >;
      const comparison = (body.comparison || []) as {
        category: string;
        current: number;
        previous: number;
        deltaPercent: number;
      }[];

      const cover = pptx.addSlide();
      cover.background = { color: '082C78' };
      cover.addText('HOMEQ BY TIMES PROPERTY', {
        x: 0.8,
        y: 1.5,
        w: 11.5,
        fontSize: 16,
        bold: true,
        color: '28D8F4',
      });
      cover.addText('Laporan Peringkat & Performa Agent', {
        x: 0.8,
        y: 2.2,
        w: 11.5,
        fontSize: 34,
        bold: true,
        color: 'FFFFFF',
      });
      cover.addText(
        `Periode Analisis: ${periodLabel} | Dicetak: ${new Date().toLocaleDateString('id-ID')}`,
        { x: 0.8, y: 3.3, w: 11.5, fontSize: 14, color: 'CBD5E1' },
      );

      const compSlide = pptx.addSlide();
      compSlide.addText('Ringkasan Perbandingan Periode (4 Kategori Terpisah)', {
        x: 0.6,
        y: 0.4,
        w: 12,
        fontSize: 20,
        bold: true,
        color: '082C78',
      });
      const compRows = [
        [
          { text: 'Kategori', options: { bold: true, fill: { color: '082C78' }, color: 'FFFFFF' } },
          { text: 'Periode Ini', options: { bold: true, fill: { color: '082C78' }, color: 'FFFFFF' } },
          { text: 'Periode Sebelumnya', options: { bold: true, fill: { color: '082C78' }, color: 'FFFFFF' } },
          { text: 'Perubahan', options: { bold: true, fill: { color: '082C78' }, color: 'FFFFFF' } },
        ],
        ...comparison.map((c) => [
          { text: CATEGORY_LABELS[c.category] || c.category },
          { text: c.current.toLocaleString('id-ID') },
          { text: c.previous.toLocaleString('id-ID') },
          { text: `${c.deltaPercent >= 0 ? '+' : ''}${c.deltaPercent}%` },
        ]),
      ];
      compSlide.addTable(compRows, {
        x: 0.6,
        y: 1.2,
        w: 12.0,
        border: { pt: 1, color: 'E2E8F0' },
        fontSize: 13,
      });

      for (const catKey of ['BEST_LISTING', 'BEST_UNIT', 'BEST_ACHIEVEMENT', 'BEST_SELLING']) {
        const slide = pptx.addSlide();
        slide.addText(`Peringkat Kategori: ${CATEGORY_LABELS[catKey]}`, {
          x: 0.6,
          y: 0.4,
          w: 12,
          fontSize: 20,
          bold: true,
          color: '082C78',
        });

        const list = (leaderboards[catKey] || []).slice(0, 10);
        const rows = [
          [
            { text: 'Rank', options: { bold: true, fill: { color: '126BFF' }, color: 'FFFFFF' } },
            { text: 'Kode', options: { bold: true, fill: { color: '126BFF' }, color: 'FFFFFF' } },
            { text: 'Nama Agent', options: { bold: true, fill: { color: '126BFF' }, color: 'FFFFFF' } },
            { text: 'Tim', options: { bold: true, fill: { color: '126BFF' }, color: 'FFFFFF' } },
            { text: 'Total Skor', options: { bold: true, fill: { color: '126BFF' }, color: 'FFFFFF' } },
          ],
          ...(list.length > 0
            ? list.map((item, idx) => [
                { text: `#${idx + 1}` },
                { text: item.agentCode },
                { text: item.fullName },
                { text: item.teamName },
                { text: item.totalValue.toLocaleString('id-ID') },
              ])
            : [[{ text: '-' }, { text: '-' }, { text: 'Belum ada data' }, { text: '-' }, { text: '0' }]]),
        ];
        slide.addTable(rows, {
          x: 0.6,
          y: 1.15,
          w: 12.0,
          border: { pt: 1, color: 'E2E8F0' },
          fontSize: 12,
        });
      }
    } else {
      pptx.title = 'Laporan Insight Website & KPR HomeQ';
      const periodLabel = String(body.periodLabel || '30 Hari Terakhir');
      const kpis = (body.kpis || []) as { label: string; value: string }[];
      const topProjects = (body.topProjects || []) as {
        name: string;
        views: number;
        waClicks: number;
      }[];
      const topBanks = (body.topBanks || []) as {
        bankName: string;
        programName: string;
        simulations: number;
      }[];

      const cover = pptx.addSlide();
      cover.background = { color: '082C78' };
      cover.addText('HOMEQ BY TIMES PROPERTY', {
        x: 0.8,
        y: 1.5,
        w: 11.5,
        fontSize: 16,
        bold: true,
        color: '28D8F4',
      });
      cover.addText('Laporan Insight Traffic & Simulasi KPR', {
        x: 0.8,
        y: 2.2,
        w: 11.5,
        fontSize: 32,
        bold: true,
        color: 'FFFFFF',
      });
      cover.addText(`Periode: ${periodLabel}`, {
        x: 0.8,
        y: 3.2,
        w: 11.5,
        fontSize: 14,
        color: 'CBD5E1',
      });

      const kpiSlide = pptx.addSlide();
      kpiSlide.addText('Ringkasan KPI Website & KPR', {
        x: 0.6,
        y: 0.4,
        w: 12,
        fontSize: 20,
        bold: true,
        color: '082C78',
      });
      kpiSlide.addTable(
        [
          [
            { text: 'Metrik', options: { bold: true, fill: { color: '082C78' }, color: 'FFFFFF' } },
            { text: 'Nilai', options: { bold: true, fill: { color: '082C78' }, color: 'FFFFFF' } },
          ],
          ...kpis.map((k) => [{ text: k.label }, { text: k.value }]),
        ],
        { x: 0.6, y: 1.2, w: 12.0, border: { pt: 1, color: 'E2E8F0' }, fontSize: 13 },
      );

      const detailSlide = pptx.addSlide();
      detailSlide.addText('Top Proyek & Simulasi Bank KPR', {
        x: 0.6,
        y: 0.4,
        w: 12,
        fontSize: 20,
        bold: true,
        color: '082C78',
      });
      detailSlide.addTable(
        [
          [
            { text: 'Proyek', options: { bold: true, fill: { color: '126BFF' }, color: 'FFFFFF' } },
            { text: 'Views', options: { bold: true, fill: { color: '126BFF' }, color: 'FFFFFF' } },
            { text: 'Klik WA', options: { bold: true, fill: { color: '126BFF' }, color: 'FFFFFF' } },
          ],
          ...topProjects.map((p) => [
            { text: p.name },
            { text: String(p.views) },
            { text: String(p.waClicks) },
          ]),
        ],
        { x: 0.6, y: 1.15, w: 5.8, border: { pt: 1, color: 'E2E8F0' }, fontSize: 11 },
      );
      detailSlide.addTable(
        [
          [
            { text: 'Bank', options: { bold: true, fill: { color: '082C78' }, color: 'FFFFFF' } },
            { text: 'Program', options: { bold: true, fill: { color: '082C78' }, color: 'FFFFFF' } },
            { text: 'Simulasi', options: { bold: true, fill: { color: '082C78' }, color: 'FFFFFF' } },
          ],
          ...topBanks.map((b) => [
            { text: b.bankName },
            { text: b.programName },
            { text: String(b.simulations) },
          ]),
        ],
        { x: 6.7, y: 1.15, w: 5.9, border: { pt: 1, color: 'E2E8F0' }, fontSize: 11 },
      );
    }

    const buffer = (await pptx.write({ outputType: 'nodebuffer' })) as Buffer;
    const filename =
      type === 'ranking'
        ? `HomeQ_Agent_Ranking_${new Date().toISOString().slice(0, 10)}.pptx`
        : `HomeQ_Website_Insight_${new Date().toISOString().slice(0, 10)}.pptx`;

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error('[admin/export-ppt POST]', error);
    return NextResponse.json({ error: 'Gagal membuat file PowerPoint.' }, { status: 500 });
  }
}

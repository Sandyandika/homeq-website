import { NextRequest, NextResponse } from 'next/server';
import PptxGenJS from 'pptxgenjs';
import { requireRole } from '@/lib/auth';

const CATEGORY_LABELS: Record<string, string> = {
  BEST_LISTING: 'Best Listing',
  BEST_UNIT: 'Best Unit',
  BEST_ACHIEVEMENT: 'Best Achievement',
  BEST_SELLING: 'Best Selling',
};
const RANKING_CATEGORIES = [
  'BEST_LISTING',
  'BEST_UNIT',
  'BEST_ACHIEVEMENT',
  'BEST_SELLING',
] as const;

function formatRankingMetric(category: string, value: number): string {
  const formatted = value.toLocaleString('id-ID');
  return category === 'BEST_ACHIEVEMENT' || category === 'BEST_SELLING'
    ? `Rp ${formatted}`
    : `${formatted} ${category === 'BEST_LISTING' ? 'listing' : 'unit'}`;
}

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
      const chartSeries = (Array.isArray(body.chartSeries) ? body.chartSeries : []) as {
        key: string;
        label: string;
        BEST_LISTING: number;
        BEST_UNIT: number;
        BEST_ACHIEVEMENT: number;
        BEST_SELLING: number;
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

      for (const catKey of RANKING_CATEGORIES) {
        const slide = pptx.addSlide();
        slide.addText(`Peringkat Kategori: ${CATEGORY_LABELS[catKey]}`, {
          x: 0.6,
          y: 0.4,
          w: 12,
          fontSize: 20,
          bold: true,
          color: '082C78',
        });

        slide.addChart(
          'line',
          [
            {
              name: CATEGORY_LABELS[catKey],
              labels: chartSeries.map((bucket) => bucket.label),
              values: chartSeries.map((bucket) => {
                const value = Number(bucket[catKey as keyof typeof bucket]);
                return Number.isFinite(value) ? value : 0;
              }),
            },
          ],
          {
            x: 0.6,
            y: 1.0,
            w: 12.0,
            h: 2.4,
            chartColors: ['126BFF'],
            showLegend: false,
            showTitle: false,
            showValue: false,
            catAxisLabelFontSize: 9,
            valAxisLabelFontSize: 9,
            showValAxisTitle: false,
          },
        );

        const list = (leaderboards[catKey] || []).slice(0, 10);
        const rows = [
          [
            { text: 'Rank', options: { bold: true, fill: { color: '126BFF' }, color: 'FFFFFF' } },
            { text: 'Kode', options: { bold: true, fill: { color: '126BFF' }, color: 'FFFFFF' } },
            { text: 'Nama Agent', options: { bold: true, fill: { color: '126BFF' }, color: 'FFFFFF' } },
            { text: 'Tim', options: { bold: true, fill: { color: '126BFF' }, color: 'FFFFFF' } },
            { text: 'Nilai Pencapaian', options: { bold: true, fill: { color: '126BFF' }, color: 'FFFFFF' } },
          ],
          ...(list.length > 0
            ? list.map((item, idx) => [
                { text: `#${idx + 1}` },
                { text: item.agentCode },
                { text: item.fullName },
                { text: item.teamName },
                { text: formatRankingMetric(catKey, item.totalValue) },
              ])
            : [[{ text: '-' }, { text: '-' }, { text: 'Belum ada data' }, { text: '-' }, { text: '0' }]]),
        ];
        slide.addTable(rows, {
          x: 0.6,
          y: 3.65,
          w: 12.0,
          border: { pt: 1, color: 'E2E8F0' },
          fontSize: 12,
        });
      }
    } else {
      pptx.title = 'Laporan Insight Website & KPR HomeQ';
      const periodLabel = String(body.periodLabel || '30 Hari Terakhir');
      const kpis = (body.kpis || []) as { label: string; value: string }[];
      const topProperties = (body.topProperties || []) as {
        name: string;
        projectName: string;
        views: number;
        waClicks: number;
      }[];
      const dailyTrend = (Array.isArray(body.dailyTrend) ? body.dailyTrend : []) as {
        date: string;
        views: number;
        waClicks: number;
        kpr: number;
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

      const trendSlide = pptx.addSlide();
      trendSlide.addText('Tren Trafik Website & Simulasi KPR', {
        x: 0.6,
        y: 0.4,
        w: 12,
        fontSize: 20,
        bold: true,
        color: '082C78',
      });
      trendSlide.addChart(
        'line',
        [
          { name: 'Views', labels: dailyTrend.map((row) => row.date), values: dailyTrend.map((row) => row.views) },
          { name: 'Klik WhatsApp', labels: dailyTrend.map((row) => row.date), values: dailyTrend.map((row) => row.waClicks) },
          { name: 'Simulasi KPR', labels: dailyTrend.map((row) => row.date), values: dailyTrend.map((row) => row.kpr) },
        ],
        {
          x: 0.6,
          y: 1.0,
          w: 12.0,
          h: 5.7,
          chartColors: ['126BFF', '10B981', 'F59E0B'],
          showLegend: true,
          showTitle: false,
          showValue: false,
          catAxisLabelFontSize: 9,
          valAxisLabelFontSize: 9,
        },
      );

      for (const metric of ['views', 'waClicks'] as const) {
        const propertySlide = pptx.addSlide();
        const title = metric === 'views' ? 'Properti Paling Banyak Dilihat' : 'Klik WhatsApp per Properti';
        propertySlide.addText(title, {
          x: 0.6,
          y: 0.4,
          w: 12,
          fontSize: 20,
          bold: true,
          color: '082C78',
        });
        propertySlide.addChart(
          'bar',
          [
            {
              name: metric === 'views' ? 'Views' : 'Klik WhatsApp',
              labels: topProperties.map((property) => property.name),
              values: topProperties.map((property) => property[metric]),
            },
          ],
          {
            x: 0.6,
            y: 1.0,
            w: 12.0,
            h: 5.8,
            catAxisLabelFontSize: 9,
            valAxisLabelFontSize: 9,
            chartColors: [metric === 'views' ? '126BFF' : '10B981'],
            showLegend: false,
            showTitle: false,
            showValue: true,
            catAxisLabelRotate: -30,
            barDir: 'bar',
          },
        );
      }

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
      detailSlide.addText('Properti Terpopuler & Simulasi Bank KPR', {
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
            { text: 'Properti', options: { bold: true, fill: { color: '126BFF' }, color: 'FFFFFF' } },
            { text: 'Proyek', options: { bold: true, fill: { color: '126BFF' }, color: 'FFFFFF' } },
            { text: 'Views', options: { bold: true, fill: { color: '126BFF' }, color: 'FFFFFF' } },
            { text: 'Klik WA', options: { bold: true, fill: { color: '126BFF' }, color: 'FFFFFF' } },
          ],
          ...topProperties.map((p) => [
            { text: p.name },
            { text: p.projectName },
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

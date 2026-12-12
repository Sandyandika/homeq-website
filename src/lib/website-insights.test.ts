import assert from 'node:assert/strict';
import test from 'node:test';
import { buildTopProperties } from '@/lib/website-insights';

test('top website insights rank individual listings by views, not combined project interactions', () => {
  const events = [
    ...Array.from({ length: 5 }, () => ({
      eventType: 'LISTING_VIEW',
      listing: { id: 1, titleType: 'Tipe A', project: { name: 'Proyek Sama' } },
    })),
    ...Array.from({ length: 2 }, () => ({
      eventType: 'LISTING_VIEW',
      listing: { id: 2, titleType: 'Tipe B', project: { name: 'Proyek Sama' } },
    })),
    ...Array.from({ length: 20 }, () => ({
      eventType: 'WHATSAPP_CLICK',
      listing: { id: 2, titleType: 'Tipe B', project: { name: 'Proyek Sama' } },
    })),
  ];

  assert.deepEqual(buildTopProperties(events), [
    { listingId: 1, name: 'Tipe A', projectName: 'Proyek Sama', views: 5, waClicks: 0 },
    { listingId: 2, name: 'Tipe B', projectName: 'Proyek Sama', views: 2, waClicks: 20 },
  ]);
});

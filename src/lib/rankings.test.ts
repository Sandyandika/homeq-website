import assert from 'node:assert/strict';
import test from 'node:test';
import { getRankingCategorySeries } from '@/lib/rankings';

test('ranking trend series preserve separate metrics for each category', () => {
  const buckets = [
    {
      key: '2026-01',
      label: 'Jan 26',
      BEST_LISTING: 4,
      BEST_UNIT: 2,
      BEST_ACHIEVEMENT: 100_000,
      BEST_SELLING: 250_000,
    },
  ];

  assert.deepEqual(getRankingCategorySeries(buckets, 'BEST_LISTING'), [
    { key: '2026-01', label: 'Jan 26', value: 4 },
  ]);
  assert.deepEqual(getRankingCategorySeries(buckets, 'BEST_SELLING'), [
    { key: '2026-01', label: 'Jan 26', value: 250_000 },
  ]);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getUniqueProjectClusterNames,
  groupListingsByProject,
} from '@/lib/project-listings';

test('multi-cluster search results render as one project card with distinct cluster names', () => {
  const listings = [
    {
      projectId: 10,
      projectName: 'HomeQ Residence',
      developerName: 'HomeQ',
      location: 'Jakarta',
      clusterName: 'Cluster A',
      basePrice: 1_000_000_000,
      isPromo: false,
      coverPhoto: null,
    },
    {
      projectId: 10,
      projectName: 'HomeQ Residence',
      developerName: 'HomeQ',
      location: 'Jakarta',
      clusterName: 'Cluster B',
      basePrice: 1_500_000_000,
      isPromo: true,
      coverPhoto: '/b.webp',
    },
  ];
  const cards = groupListingsByProject(listings);

  assert.equal(cards.length, 1);
  assert.equal(cards[0].unitCount, 2);
  assert.deepEqual(cards[0].clusters, ['Cluster A', 'Cluster B']);
  assert.equal(cards[0].minPrice, 1_000_000_000);
  assert.equal(cards[0].maxPrice, 1_500_000_000);
  assert.equal(cards[0].hasPromo, true);
  assert.deepEqual(
    getUniqueProjectClusterNames([
      { clusterName: 'Cluster A' },
      { clusterName: 'Cluster A' },
      { clusterName: 'Cluster B' },
      { clusterName: null },
    ]),
    ['Cluster A', 'Cluster B'],
  );
});

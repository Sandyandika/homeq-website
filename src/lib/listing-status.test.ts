import assert from 'node:assert/strict';
import test from 'node:test';
import { canTransitionListingStatus } from '@/lib/listing-status';

test('listing statuses only follow the PRD validation lifecycle', () => {
  assert.equal(canTransitionListingStatus('DRAFT', 'APPROVED'), true);
  assert.equal(canTransitionListingStatus('APPROVED', 'PUBLISHED'), true);
  assert.equal(canTransitionListingStatus('PUBLISHED', 'ARCHIVED'), true);
  assert.equal(canTransitionListingStatus('DRAFT', 'ARCHIVED'), false);
  assert.equal(canTransitionListingStatus('APPROVED', 'DRAFT'), false);
  assert.equal(canTransitionListingStatus('ARCHIVED', 'DRAFT'), false);
});

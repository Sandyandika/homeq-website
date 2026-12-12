import type { AdminListingStatus } from '@prisma/client';

const ALLOWED_TRANSITIONS: Record<AdminListingStatus, readonly AdminListingStatus[]> = {
  DRAFT: ['DRAFT', 'APPROVED'],
  APPROVED: ['APPROVED', 'PUBLISHED'],
  PUBLISHED: ['PUBLISHED', 'ARCHIVED'],
  ARCHIVED: ['ARCHIVED'],
};

export function canTransitionListingStatus(
  current: AdminListingStatus,
  next: AdminListingStatus
): boolean {
  return ALLOWED_TRANSITIONS[current].includes(next);
}

import type { Review, ReviewTarget } from '@prisma/client';

export interface CreateReviewInput {
  targetType: ReviewTarget;
  targetId: string;
  rating: number;
  comment: string;
}

export interface ReviewSummary {
  average: number;
  count: number;
  /** index 0 = 1 star … index 4 = 5 stars */
  distribution: number[];
}

export interface Eligibility {
  eligible: boolean;
  reason?: 'LOGIN' | 'OWN_LISTING' | 'NO_COMPLETED_VISIT' | 'ALREADY_REVIEWED';
  review?: Review | null;
}

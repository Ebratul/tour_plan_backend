import { z } from 'zod';
import { idParam, listQuery } from '../../utils/validation';
import { REVIEW_STATUSES, REVIEW_TARGETS } from './review.constant';

const target = { targetType: z.enum(REVIEW_TARGETS), targetId: z.string().min(1) };

export const ReviewValidation = {
  create: z.object({
    body: z.object({ ...target, rating: z.coerce.number().int().min(1).max(5), comment: z.string().trim().min(3, 'Write a few words').max(1000) }),
  }),
  update: z.object({
    params: idParam,
    body: z.object({ rating: z.coerce.number().int().min(1).max(5).optional(), comment: z.string().trim().min(3).max(1000).optional() }),
  }),
  list: z.object({
    query: listQuery.extend({ targetType: z.enum(REVIEW_TARGETS).optional(), targetId: z.string().optional(), status: z.enum(REVIEW_STATUSES).optional() }),
  }),
  eligibility: z.object({ query: z.object(target) }),
  status: z.object({ params: idParam, body: z.object({ status: z.enum(REVIEW_STATUSES) }) }),
};

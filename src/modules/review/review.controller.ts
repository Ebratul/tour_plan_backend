import type { ReviewTarget } from '@prisma/client';
import { catchAsync } from '../../utils/catchAsync';
import { crudController } from '../../utils/crudController';
import { sendResponse } from '../../utils/sendResponse';
import { ReviewService } from './review.service';

export const ReviewController = {
  ...crudController(ReviewService, 'Review'),
  list: catchAsync(async (req, res) => {
    const q = req.query as { targetType?: ReviewTarget; targetId?: string };
    const [{ data, meta }, summary] = await Promise.all([
      ReviewService.list(req.query, req.user),
      q.targetType && q.targetId ? ReviewService.summary(q.targetType, q.targetId) : undefined,
    ]);
    res.status(200).json({ success: true, message: 'Reviews retrieved', data, meta: { ...meta, ...(summary ? { summary } : {}) } });
  }),
  eligibility: catchAsync(async (req, res) => {
    const q = req.query as { targetType: ReviewTarget; targetId: string };
    sendResponse(res, { message: 'Eligibility checked', data: await ReviewService.eligibility(q.targetType, q.targetId, req.user) });
  }),
  create: catchAsync(async (req, res) => sendResponse(res, { statusCode: 201, message: 'Thanks for your review', data: await ReviewService.create(req.body, req.user!) })),
};
